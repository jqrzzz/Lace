import type Stripe from "stripe";
import type { LaceServiceClient } from "@/lib/db";
import type { OrderShippingAddress } from "@/lib/lace/types";

function stripeAddrToJson(
  a: Stripe.Address | null | undefined,
  recipient?: string | null,
): OrderShippingAddress | null {
  if (!a) return null;
  return {
    name: recipient?.trim() || null,
    line1: a.line1 ?? null,
    line2: a.line2 ?? null,
    city: a.city ?? null,
    state: a.state ?? null,
    zip: a.postal_code ?? null,
    country: a.country ?? null,
  };
}

// A Stripe account can host multiple shops. Check the store marker before
// fetching any line items. Sessions created before the marker was introduced
// used paired veil totals for the one-for-one mission.
export function isPaidLaceCheckout(session: Stripe.Checkout.Session): boolean {
  if (session.mode !== "payment" || session.status !== "complete" ||
      session.payment_status !== "paid") return false;
  const meta = session.metadata;
  if (meta?.store != null) return meta.store === "lace";
  return Boolean(meta && /^[1-9]\d*$/.test(meta.total_veils) &&
    meta.total_veils === meta.gifted_veils);
}

function paidLine(item: Stripe.LineItem) {
  const product = item.price?.product;
  const expanded = product && typeof product === "object" && !("deleted" in product)
    ? product : null;
  const metadata = expanded?.metadata ?? {};
  const quantity = item.quantity;
  if (!item.id || !quantity || !Number.isSafeInteger(quantity) || quantity < 1) {
    throw new Error("Invalid Stripe line item");
  }
  const unit = item.price?.unit_amount ?? item.amount_subtotal / quantity;
  if (!Number.isSafeInteger(unit) || unit < 0) {
    throw new Error("Invalid Stripe unit amount");
  }

  return {
    id: item.id,
    // Legacy product_id is a product slug, never a variant SKU.
    sku: metadata.sku || null,
    name: metadata.canonical_name || expanded?.name || item.description || "Veil",
    variant_name: metadata.color || null,
    unit_price_cents: unit,
    quantity,
    metadata,
  };
}

export async function handleCheckoutCompleted(
  session: Stripe.Checkout.Session,
  lineItems: Stripe.LineItem[],
  db: LaceServiceClient,
) {
  if (!isPaidLaceCheckout(session)) throw new Error("Expected a paid Lace checkout");
  const items = lineItems.map(paidLine);
  const subtotal = items.reduce((n, line) => n + line.unit_price_cents * line.quantity, 0);
  if (!items.length || session.amount_total == null || session.amount_subtotal !== subtotal) {
    throw new Error("Incomplete Stripe checkout totals");
  }

  const email = (session.customer_email || session.customer_details?.email || "").trim().toLowerCase();
  const name = session.customer_details?.name?.trim() || null;
  const [firstName, ...rest] = name?.split(/\s+/) ?? [];
  // Pre-Basil Stripe endpoints used top-level shipping_details.
  const legacy = session as Stripe.Checkout.Session & {
    shipping_details?: { address?: Stripe.Address | null; name?: string | null } | null;
  };
  const destination = session.collected_information?.shipping_details ?? legacy.shipping_details;
  const details = session.total_details;
  const tax = details?.amount_tax ?? 0;
  const discount = details?.amount_discount ?? 0;

  // Supabase runs the RPC as one transaction. Never fall back to individual
  // inserts or to local state when the database is unavailable.
  const { data, error } = await db.rpc("ingest_paid_checkout", {
    p_session: {
      id: session.id,
      payment_status: session.payment_status,
      payment_intent: typeof session.payment_intent === "string"
        ? session.payment_intent : session.payment_intent?.id ?? null,
      stripe_customer_id: typeof session.customer === "string"
        ? session.customer : session.customer?.id ?? null,
      customer_email: email,
      customer_name: name,
      first_name: firstName || null,
      last_name: rest.join(" ") || null,
      subtotal_cents: subtotal,
      total_cents: session.amount_total,
      shipping_cents: details?.amount_shipping ??
        Math.max(0, session.amount_total - subtotal - tax + discount),
      tax_cents: tax,
      discount_cents: discount,
      currency: (session.currency ?? "USD").toUpperCase(),
      shipping_address: stripeAddrToJson(destination?.address, destination?.name),
      metadata: session.metadata ?? {},
    },
    p_items: items,
  });
  if (error || !data?.order_id || typeof data.duplicate !== "boolean" ||
      !Array.isArray(data.inventory_issues)) {
    throw new Error(`Unable to persist checkout (${error?.code ?? "invalid response"})`);
  }
  return data as { order_id: string; duplicate: boolean; inventory_issues: unknown[] };
}
