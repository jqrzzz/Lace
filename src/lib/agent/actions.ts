// ─────────────────────────────────────────────────────────────
// Lace — Concrete state-mutation handlers.
//
// Each function here is a single small DB write the agent or the
// admin UI can run. The agent calls these via tryRealExecution()
// in store.ts when an approval is approved; the admin API routes
// call them directly when mom takes action from a page.
//
// Every handler:
//   - takes a typed payload + db client + actor label
//   - writes the change with a single UPDATE
//   - writes one audit_log row
//   - returns { ok, effects, sessionNote, error? }
//
// Returns are uniform so callers (approval simulator, REST routes)
// can share the same response shape.
// ─────────────────────────────────────────────────────────────

import Stripe from "stripe";
import type { LaceServiceClient } from "@/lib/db";
import { sendRefundEmail } from "@/lib/email";
import { writeAudit } from "./store";

export interface ActionResult {
  ok: boolean;
  effects: string[];
  sessionNote: string;
  error?: string;
}

export interface ActionContext {
  actorLabel: string;
  /** 'user' for mom / staff / approver; 'agent' if the agent is acting. */
  actorType?: "user" | "agent";
  /** Optional approval id to thread into the audit row. */
  approvalId?: string | null;
}

function nowIso() {
  return new Date().toISOString();
}

// ── Orders ─────────────────────────────────────────────────────

export interface MarkOrderShippedPayload {
  order_number: string;
  tracking_number?: string;
  carrier?: string;
}

export async function markOrderShipped(
  db: LaceServiceClient,
  payload: MarkOrderShippedPayload,
  ctx: ActionContext,
): Promise<ActionResult> {
  const orderNumber = payload.order_number;
  if (!orderNumber) {
    return notOk("Missing order number.");
  }
  const update: Record<string, unknown> = {
    status: "shipped",
    shipped_at: nowIso(),
  };
  if (payload.tracking_number) update.tracking_number = payload.tracking_number;
  if (payload.carrier) update.carrier = payload.carrier;

  const { data, error } = await db
    .from("orders")
    .update(update)
    .eq("order_number", orderNumber)
    .in("status", ["paid", "processing"])
    .is("metadata->inventory_issues->0", null)
    .select("id, order_number")
    .maybeSingle();
  if (error?.code === "LC422") return notOk("Review the recipient, shipping address and order items first.");
  if (error?.code === "LC423") return notOk("Resolve the stock hold in Inventory first.");
  if (error || !data) {
    return notOk(
      `Couldn't mark ${orderNumber} shipped${error ? `: ${error.message}` : " — not found, on hold or no longer eligible"}.`,
    );
  }
  const human = `Marked ${data.order_number ?? orderNumber} shipped${
    payload.tracking_number ? ` (tracking ${payload.tracking_number})` : ""
  }.`;
  await writeAudit({
    actor_type: ctx.actorType ?? "user",
    actor_label: ctx.actorLabel,
    action: "order.mark_shipped",
    entity_type: "order",
    entity_id: data.id,
    metadata: {
      order_number: data.order_number,
      tracking_number: payload.tracking_number ?? null,
      carrier: payload.carrier ?? null,
      approval_id: ctx.approvalId ?? null,
    },
  });
  return { ok: true, effects: [human], sessionNote: human };
}

export interface AddTrackingPayload {
  order_number: string;
  tracking_number: string;
  carrier?: string;
}

export async function addTrackingNumber(
  db: LaceServiceClient,
  payload: AddTrackingPayload,
  ctx: ActionContext,
): Promise<ActionResult> {
  if (!payload.order_number || !payload.tracking_number) {
    return notOk("Order number and tracking number are required.");
  }
  const update: Record<string, unknown> = {
    tracking_number: payload.tracking_number,
  };
  if (payload.carrier) update.carrier = payload.carrier;
  const { data, error } = await db
    .from("orders")
    .update(update)
    .eq("order_number", payload.order_number)
    .in("status", ["paid", "processing", "shipped"])
    .is("metadata->inventory_issues->0", null)
    .select("id, order_number")
    .maybeSingle();
  if (error?.code === "LC422") return notOk("Review the recipient, shipping address and order items first.");
  if (error?.code === "LC423") return notOk("Resolve the stock hold in Inventory first.");
  if (error || !data) {
    return notOk(
      `Couldn't update ${payload.order_number}${error ? `: ${error.message}` : " — not found, on hold or no longer eligible"}.`,
    );
  }
  const human = `Tracking ${payload.tracking_number} added to ${data.order_number ?? payload.order_number}.`;
  await writeAudit({
    actor_type: ctx.actorType ?? "user",
    actor_label: ctx.actorLabel,
    action: "order.add_tracking",
    entity_type: "order",
    entity_id: data.id,
    metadata: {
      order_number: data.order_number,
      tracking_number: payload.tracking_number,
      carrier: payload.carrier ?? null,
      approval_id: ctx.approvalId ?? null,
    },
  });
  return { ok: true, effects: [human], sessionNote: human };
}

export interface RefundOrderPayload {
  order_number: string;
  request_id?: string;
  amount_cents?: number;
  reason: string;
}

export function isRefundRequestId(id: unknown): id is string {
  return typeof id === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

export function isRefundAmount(cents: unknown): cents is number {
  return typeof cents === "number" && Number.isSafeInteger(cents) && cents > 0;
}

// The direct action and the Stripe webhook share a single ledger transaction.
// Only the first confirmed receipt may trigger a customer notice.
export async function refundOrder(
  db: LaceServiceClient,
  payload: RefundOrderPayload,
  ctx: ActionContext,
): Promise<ActionResult> {
  if (typeof payload.order_number !== "string" || !payload.order_number.trim() ||
      typeof payload.reason !== "string" || !payload.reason.trim() || payload.reason.includes("\0")) {
    return notOk("Order number and reason are required for refunds.");
  }
  const request = payload.request_id ?? ctx.approvalId;
  if (!isRefundRequestId(request)) return notOk("A refund request ID is required.");
  const requestId = request.toLowerCase();
  if ("amount_cents" in payload && !isRefundAmount(payload.amount_cents)) {
    return notOk("Enter a positive refund amount in whole cents.");
  }
  const stripeKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!stripeKey) return notOk("Refunds are unavailable until Stripe is configured.");

  const { data: order, error: readErr } = await db
    .from("orders")
    .select("id, order_number, total_cents, stripe_payment_intent, status, customer_email, customer_name")
    .eq("order_number", payload.order_number)
    .maybeSingle();
  if (readErr || !order) return notOk("Could not verify this order.");
  if (!["paid", "processing", "shipped", "delivered", "refunded"].includes(order.status) ||
      typeof order.stripe_payment_intent !== "string" || !/^pi_\w+$/.test(order.stripe_payment_intent)) {
    return notOk("This order has no eligible Stripe payment.");
  }
  const amount = payload.amount_cents ?? order.total_cents;
  if (!isRefundAmount(order.total_cents) || amount > order.total_cents) {
    return notOk("Refund amount exceeds the original payment.");
  }

  // Stripe may expire its idempotency key. Check the durable receipt first.
  const { data: prior, error: auditError } = await db.from("audit_log")
    .select("metadata").eq("action", "order.refund").eq("entity_type", "order")
    .eq("entity_id", order.id).eq("metadata->>request_id", requestId).maybeSingle();
  if (auditError) return notOk("Could not verify previous refunds. No new refund was requested.");
  if (prior) {
    const receipt = prior.metadata;
    if (receipt?.simulated !== false || typeof receipt.stripe_refund_id !== "string" ||
        !receipt.stripe_refund_id.trim() || receipt.amount_cents !== amount) {
      return notOk("This request ID was already used. Review the order before continuing.");
    }
    const note = `This refund on ${order.order_number} was already confirmed.`;
    return { ok: true, effects: [note], sessionNote: note };
  }
  if (order.status === "refunded") return notOk(`${order.order_number} has already been refunded.`);

  let refund: Stripe.Refund;
  try {
    const stripe = new Stripe(stripeKey, { apiVersion: "2026-03-25.dahlia" });
    refund = await stripe.refunds.create({
      payment_intent: order.stripe_payment_intent,
      amount,
      reason: "requested_by_customer",
      metadata: {
        store: "lace",
        request_id: requestId,
        order_number: order.order_number,
        reason: payload.reason.slice(0, 500),
      },
    }, { idempotencyKey: `lace:refund:${order.id}:${requestId}` });
  } catch {
    return notOk("Stripe could not confirm the refund. Check Stripe before starting another refund.");
  }
  const returnedIntent = typeof refund.payment_intent === "string"
    ? refund.payment_intent : refund.payment_intent?.id;
  if (refund.status !== "succeeded" || !refund.id || refund.amount !== amount || !refund.currency ||
      returnedIntent !== order.stripe_payment_intent) {
    return notOk("The refund is not confirmed. Check its status in Stripe before trying again.");
  }

  const unrecorded = "Stripe confirmed the refund, but the order record could not be verified. Check Stripe and the books before starting another refund.";
  let full: boolean;
  let duplicate: boolean;
  try {
    const { data, error } = await db.rpc("record_order_refund", {
      p_intent: order.stripe_payment_intent,
      p_refund: refund.id,
      p_cents: amount,
      p_currency: refund.currency,
      p_actor: ctx.actorLabel,
      p_reason: payload.reason,
      p_request_id: requestId,
    });
    if (error || !data || data.number !== order.order_number ||
        typeof data.full !== "boolean" || typeof data.duplicate !== "boolean") {
      return notOk(unrecorded);
    }
    full = data.full;
    duplicate = data.duplicate;
  } catch {
    return notOk(unrecorded);
  }

  if (!duplicate && order.customer_email) {
    await sendRefundEmail({
      to: order.customer_email,
      firstName: typeof order.customer_name === "string" ? order.customer_name.split(" ")[0] : null,
      orderNumber: order.order_number,
      amountCents: amount,
      isFull: full,
    });
  }
  const human = duplicate
    ? `This refund on ${order.order_number} was already confirmed.`
    : `Refunded $${(amount / 100).toFixed(2)} on ${order.order_number} via Stripe.`;
  return { ok: true, effects: [human], sessionNote: human };
}

// ── Mission ────────────────────────────────────────────────────

export interface AssignMissionGiftPayload {
  gift_id: string;
  recipient_id: string;
}

export async function assignMissionGift(
  db: LaceServiceClient,
  payload: AssignMissionGiftPayload,
  ctx: ActionContext,
): Promise<ActionResult> {
  if (!payload.gift_id || !payload.recipient_id) {
    return notOk("Gift id and recipient id are required.");
  }
  const { data, error } = await db
    .from("mission_gifts")
    .update({
      recipient_id: payload.recipient_id,
      status: "allocated",
      allocated_at: nowIso(),
    })
    .eq("id", payload.gift_id)
    .select("id")
    .maybeSingle();
  if (error || !data) {
    return notOk(
      `Couldn't assign gift${error ? `: ${error.message}` : " — not found"}.`,
    );
  }
  const human = `Gift assigned to recipient ${payload.recipient_id.slice(0, 8)}….`;
  await writeAudit({
    actor_type: ctx.actorType ?? "user",
    actor_label: ctx.actorLabel,
    action: "mission_gift.assign",
    entity_type: "mission_gift",
    entity_id: data.id,
    metadata: {
      recipient_id: payload.recipient_id,
      approval_id: ctx.approvalId ?? null,
    },
  });
  return { ok: true, effects: [human], sessionNote: human };
}

export interface MarkGiftDeliveredPayload {
  gift_id: string;
  story?: string;
}

export async function markGiftDelivered(
  db: LaceServiceClient,
  payload: MarkGiftDeliveredPayload,
  ctx: ActionContext,
): Promise<ActionResult> {
  if (!payload.gift_id) {
    return notOk("Gift id is required.");
  }
  const update: Record<string, unknown> = {
    status: "delivered",
    delivered_at: nowIso(),
  };
  if (typeof payload.story === "string") update.story = payload.story;
  const { data, error } = await db
    .from("mission_gifts")
    .update(update)
    .eq("id", payload.gift_id)
    .select("id")
    .maybeSingle();
  if (error || !data) {
    return notOk(
      `Couldn't mark gift delivered${error ? `: ${error.message}` : " — not found"}.`,
    );
  }
  const human = "Gift marked delivered.";
  await writeAudit({
    actor_type: ctx.actorType ?? "user",
    actor_label: ctx.actorLabel,
    action: "mission_gift.deliver",
    entity_type: "mission_gift",
    entity_id: data.id,
    metadata: { approval_id: ctx.approvalId ?? null },
  });
  return { ok: true, effects: [human], sessionNote: human };
}

// ── Customers ─────────────────────────────────────────────────

export interface TagCustomerPayload {
  customer_id: string;
  tag: string;
}

export async function tagCustomer(
  db: LaceServiceClient,
  payload: TagCustomerPayload,
  ctx: ActionContext,
): Promise<ActionResult> {
  if (!payload.customer_id || !payload.tag) {
    return notOk("Customer id and tag are required.");
  }
  const { data: row, error: readErr } = await db
    .from("customers")
    .select("id, tags")
    .eq("id", payload.customer_id)
    .maybeSingle();
  if (readErr || !row) {
    return notOk(
      `Couldn't tag customer${readErr ? `: ${readErr.message}` : " — not found"}.`,
    );
  }
  const existing: string[] = Array.isArray(
    (row as { tags?: unknown }).tags,
  )
    ? ((row as { tags: string[] }).tags as string[])
    : [];
  const tags = Array.from(new Set([...existing, payload.tag]));
  const { error: writeErr } = await db
    .from("customers")
    .update({ tags })
    .eq("id", payload.customer_id);
  if (writeErr) {
    return notOk(`Couldn't tag customer: ${writeErr.message}.`);
  }
  const human = `Tagged customer with "${payload.tag}".`;
  await writeAudit({
    actor_type: ctx.actorType ?? "user",
    actor_label: ctx.actorLabel,
    action: "customer.tag",
    entity_type: "customer",
    entity_id: payload.customer_id,
    metadata: { tag: payload.tag, approval_id: ctx.approvalId ?? null },
  });
  return { ok: true, effects: [human], sessionNote: human };
}

// ── Catalog ────────────────────────────────────────────────────

const PRODUCT_CATEGORIES = [
  "signature",
  "essentials",
  "limited",
  "centennial",
  "accessories",
] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

const SLUG_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

export interface ProductMetadataPatch {
  style?: string;
  preOrder?: boolean;
  features?: string[];
  care?: string[];
}

export interface CreateProductPayload {
  slug: string;
  name: string;
  subtitle?: string;
  description?: string;
  category: ProductCategory;
  price_cents: number;
  compare_at_cents?: number | null;
  featured?: boolean;
  sort?: number;
  accent_gradient?: string;
  hero_copy?: string;
  metadata?: ProductMetadataPatch;
}

function validateProductCore(
  p: Partial<CreateProductPayload>,
): string | null {
  if (!p.name?.trim()) return "Name is required.";
  if (!p.slug?.trim()) return "Slug is required.";
  if (!SLUG_PATTERN.test(p.slug))
    return "Slug must be lowercase letters, numbers, and dashes only.";
  if (!p.category || !PRODUCT_CATEGORIES.includes(p.category))
    return "Pick a valid collection.";
  if (typeof p.price_cents !== "number" || p.price_cents < 0)
    return "Price must be 0 or more.";
  if (
    p.compare_at_cents != null &&
    (typeof p.compare_at_cents !== "number" ||
      p.compare_at_cents < p.price_cents)
  ) {
    return "Compare-at price must be at or above the price.";
  }
  return null;
}

export async function createProduct(
  db: LaceServiceClient,
  payload: CreateProductPayload,
  ctx: ActionContext,
): Promise<ActionResult> {
  const err = validateProductCore(payload);
  if (err) return notOk(err);

  const slug = payload.slug.trim().toLowerCase();
  // Make sure the slug isn't already taken — surfacing a friendly
  // message beats the bare unique-constraint error from Postgres.
  const existing = await db
    .from("products")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();
  if (existing.data) {
    return notOk(`A product with slug "${slug}" already exists.`);
  }

  const insertRow: Record<string, unknown> = {
    slug,
    name: payload.name.trim(),
    subtitle: payload.subtitle?.trim() || null,
    description: payload.description?.trim() || null,
    category: payload.category,
    price_cents: payload.price_cents,
    compare_at_cents: payload.compare_at_cents ?? null,
    featured: payload.featured ?? false,
    sort: payload.sort ?? 0,
    accent_gradient: payload.accent_gradient?.trim() || null,
    hero_copy: payload.hero_copy?.trim() || null,
    metadata: payload.metadata ?? {},
  };

  const { data, error } = await db
    .from("products")
    .insert(insertRow)
    .select("id, slug, name")
    .single();
  if (error || !data) {
    return notOk(`Couldn't create product: ${error?.message ?? "unknown"}.`);
  }
  await writeAudit({
    actor_type: ctx.actorType ?? "user",
    actor_label: ctx.actorLabel,
    action: "product.create",
    entity_type: "product",
    entity_id: data.id,
    metadata: { slug, name: payload.name, approval_id: ctx.approvalId ?? null },
  });
  return {
    ok: true,
    effects: [`Created product "${payload.name}".`],
    sessionNote: `Created product "${payload.name}".`,
  };
}

export interface UpdateProductPayload {
  name?: string;
  subtitle?: string | null;
  description?: string | null;
  category?: ProductCategory;
  price_cents?: number;
  compare_at_cents?: number | null;
  featured?: boolean;
  sort?: number;
  accent_gradient?: string | null;
  hero_copy?: string | null;
  metadata?: ProductMetadataPatch;
}

export async function updateProduct(
  db: LaceServiceClient,
  slug: string,
  payload: UpdateProductPayload,
  ctx: ActionContext,
): Promise<ActionResult> {
  if (!slug) return notOk("Slug is required.");

  const patch: Record<string, unknown> = {};
  if (payload.name !== undefined) {
    if (!payload.name.trim()) return notOk("Name can't be empty.");
    patch.name = payload.name.trim();
  }
  if (payload.subtitle !== undefined)
    patch.subtitle = payload.subtitle?.trim() || null;
  if (payload.description !== undefined)
    patch.description = payload.description?.trim() || null;
  if (payload.category !== undefined) {
    if (!PRODUCT_CATEGORIES.includes(payload.category))
      return notOk("Pick a valid collection.");
    patch.category = payload.category;
  }
  if (payload.price_cents !== undefined) {
    if (typeof payload.price_cents !== "number" || payload.price_cents < 0)
      return notOk("Price must be 0 or more.");
    patch.price_cents = payload.price_cents;
  }
  if (payload.compare_at_cents !== undefined) {
    const c = payload.compare_at_cents;
    if (c != null && (typeof c !== "number" || c < 0))
      return notOk("Compare-at must be 0 or more.");
    if (
      c != null &&
      patch.price_cents != null &&
      c < (patch.price_cents as number)
    )
      return notOk("Compare-at must be at or above the price.");
    patch.compare_at_cents = c;
  }
  if (payload.featured !== undefined) patch.featured = payload.featured;
  if (payload.sort !== undefined) patch.sort = payload.sort;
  if (payload.accent_gradient !== undefined)
    patch.accent_gradient = payload.accent_gradient?.trim() || null;
  if (payload.hero_copy !== undefined)
    patch.hero_copy = payload.hero_copy?.trim() || null;
  if (payload.metadata !== undefined) patch.metadata = payload.metadata;

  if (Object.keys(patch).length === 0) {
    return notOk("Nothing to update.");
  }

  const { data, error } = await db
    .from("products")
    .update(patch)
    .eq("slug", slug)
    .select("id, slug, name")
    .maybeSingle();
  if (error || !data) {
    return notOk(
      `Couldn't update product${error ? `: ${error.message}` : " — not found"}.`,
    );
  }
  await writeAudit({
    actor_type: ctx.actorType ?? "user",
    actor_label: ctx.actorLabel,
    action: "product.update",
    entity_type: "product",
    entity_id: data.id,
    metadata: {
      slug: data.slug,
      changed_fields: Object.keys(patch),
      approval_id: ctx.approvalId ?? null,
    },
  });
  return {
    ok: true,
    effects: [`Updated "${data.name}".`],
    sessionNote: `Updated "${data.name}".`,
  };
}

async function setProductActive(
  db: LaceServiceClient,
  slug: string,
  active: boolean,
  ctx: ActionContext,
): Promise<ActionResult> {
  if (!slug) return notOk("Slug is required.");
  const { data, error } = await db
    .from("products")
    .update({ active })
    .eq("slug", slug)
    .select("id, slug, name")
    .maybeSingle();
  if (error || !data) {
    return notOk(
      `Couldn't ${active ? "restore" : "archive"} product${error ? `: ${error.message}` : " — not found"}.`,
    );
  }
  const verb = active ? "restored" : "archived";
  await writeAudit({
    actor_type: ctx.actorType ?? "user",
    actor_label: ctx.actorLabel,
    action: active ? "product.restore" : "product.archive",
    entity_type: "product",
    entity_id: data.id,
    metadata: { slug: data.slug, approval_id: ctx.approvalId ?? null },
  });
  return {
    ok: true,
    effects: [`${data.name} ${verb}.`],
    sessionNote: `${data.name} ${verb}.`,
  };
}

export async function archiveProductBySlug(
  db: LaceServiceClient,
  slug: string,
  ctx: ActionContext,
): Promise<ActionResult> {
  return setProductActive(db, slug, false, ctx);
}

export async function restoreProductBySlug(
  db: LaceServiceClient,
  slug: string,
  ctx: ActionContext,
): Promise<ActionResult> {
  return setProductActive(db, slug, true, ctx);
}

function notOk(message: string): ActionResult {
  return {
    ok: false,
    effects: [message],
    sessionNote: message,
    error: message,
  };
}
