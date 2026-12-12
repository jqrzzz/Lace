// Tests for shared state mutations. Stripe and email use test doubles.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeMockDb, findCall, type MockCall } from "@/test/supabase-mock";
import type { ActionContext } from "./actions";

let calls: MockCall[];
let dbInstance: unknown;

const { createRefund, sendRefundEmail } = vi.hoisted(() => ({
  createRefund: vi.fn(), sendRefundEmail: vi.fn(),
}));
vi.mock("stripe", () => ({
  default: class MockStripe {
    refunds = { create: createRefund };
  },
}));
vi.mock("@/lib/email", () => ({ sendRefundEmail }));

vi.mock("@/lib/db", () => ({
  getLaceDb: () => dbInstance,
  isLaceDbConfigured: () => true,
}));

// writeAudit lives on @/lib/agent/store and goes back through getLaceDb.
// We don't need to stub it explicitly — the same mock client receives
// the audit insert and we can assert on it.

import {
  addTrackingNumber,
  assignMissionGift,
  markGiftDelivered,
  markOrderShipped,
  refundOrder,
  tagCustomer,
} from "./actions";

const ctx: ActionContext = {
  actorLabel: "Luz Maria (owner)",
  actorType: "user",
  approvalId: null,
};

function setup(scenarioOverrides: Parameters<typeof makeMockDb>[0] = {}) {
  const handle = makeMockDb(scenarioOverrides);
  dbInstance = handle.db;
  calls = handle.calls;
  return handle;
}

describe("markOrderShipped", () => {
  it("updates the order and writes one audit row", async () => {
    setup({
      updates: {
        orders: { data: { id: "order-1", order_number: "LL-2026-1042" } },
      },
    });

    const r = await markOrderShipped(
      dbInstance as never,
      {
        order_number: "LL-2026-1042",
        tracking_number: "9405511899223456789001",
        carrier: "usps",
      },
      ctx,
    );

    expect(r.ok).toBe(true);
    expect(r.effects[0]).toContain("shipped");

    const update = findCall(calls, { table: "orders", op: "update" });
    expect(update?.payload).toMatchObject({
      status: "shipped",
      tracking_number: "9405511899223456789001",
      carrier: "usps",
    });
    expect((update?.payload as Record<string, unknown>).shipped_at).toEqual(
      expect.any(String),
    );
    expect(update?.filters).toMatchObject({ order_number: "LL-2026-1042" });

    const audit = findCall(calls, { table: "audit_log", op: "insert" });
    expect(audit?.payload).toMatchObject({
      actor_type: "user",
      actor_label: "Luz Maria (owner)",
      action: "order.mark_shipped",
      entity_type: "order",
    });
  });

  it("returns ok=false when the order isn't found", async () => {
    setup({ updates: { orders: { data: null } } });
    const r = await markOrderShipped(
      dbInstance as never,
      { order_number: "LL-2026-9999" },
      ctx,
    );
    expect(r.ok).toBe(false);
    expect(r.error).toContain("LL-2026-9999");
    // No audit row when the action didn't actually happen.
    expect(findCall(calls, { table: "audit_log", op: "insert" })).toBeUndefined();
  });

  it("rejects empty order number with a friendly message", async () => {
    setup();
    const r = await markOrderShipped(
      dbInstance as never,
      { order_number: "" },
      ctx,
    );
    expect(r.ok).toBe(false);
    expect(r.error).toContain("Missing order number");
  });
});

describe("addTrackingNumber", () => {
  it("updates tracking_number + carrier without touching status", async () => {
    setup({
      updates: {
        orders: { data: { id: "order-1", order_number: "LL-2026-1042" } },
      },
    });
    const r = await addTrackingNumber(
      dbInstance as never,
      {
        order_number: "LL-2026-1042",
        tracking_number: "TRK-1",
        carrier: "ups",
      },
      ctx,
    );
    expect(r.ok).toBe(true);
    const update = findCall(calls, { table: "orders", op: "update" });
    expect(update?.payload).toMatchObject({
      tracking_number: "TRK-1",
      carrier: "ups",
    });
    // Status MUST NOT be in the patch — adding tracking doesn't ship.
    expect((update?.payload as Record<string, unknown>).status).toBeUndefined();
    expect(findCall(calls, { table: "audit_log", op: "insert" })?.payload)
      .toMatchObject({ action: "order.add_tracking" });
  });

  it("requires both order number and tracking number", async () => {
    setup();
    const a = await addTrackingNumber(
      dbInstance as never,
      { order_number: "", tracking_number: "TRK-1" },
      ctx,
    );
    expect(a.ok).toBe(false);
    const b = await addTrackingNumber(
      dbInstance as never,
      { order_number: "LL-1", tracking_number: "" },
      ctx,
    );
    expect(b.ok).toBe(false);
  });
});

describe("refundOrder", () => {
  const requestId = "18ab0b0d-7dac-4607-b885-8c66afc1ecb6";
  const order = {
    id: "order-1", order_number: "LL-2026-1042", total_cents: 4900,
    stripe_payment_intent: "pi_test", status: "paid", customer_email: "customer@example.test",
    customer_name: "Luz Test",
  };
  const input = { order_number: order.order_number, request_id: requestId, reason: "Requested return" };
  const refund = { currency: "usd", id: "re_test", amount: 4900, status: "succeeded", payment_intent: "pi_test" };
  const result = { number: order.order_number, full: true, duplicate: false };
  const rpc = vi.fn();

  function prepare(
    change: Record<string, unknown> = {},
    audit: { data: unknown; error?: unknown } = { data: null },
  ) {
    const { db } = setup({ selects: { orders: { data: { ...order, ...change } }, audit_log: audit } });
    return { ...(db as object), rpc } as never;
  }

  beforeEach(() => {
    vi.stubEnv("STRIPE_SECRET_KEY", "mock");
    createRefund.mockResolvedValue(refund);
    rpc.mockResolvedValue({ data: result, error: null });
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetAllMocks();
  });

  it("refuses simulated refunds when Stripe is unavailable", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", " ");
    expect((await refundOrder(prepare(), input, ctx)).ok).toBe(false);
    expect(calls).toHaveLength(0);
    expect(createRefund).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
    expect(sendRefundEmail).not.toHaveBeenCalled();
  });

  it.each([
    { amount_cents: 0 }, { amount_cents: -1 }, { amount_cents: 0.5 }, { amount_cents: 5000 },
    { amount_cents: undefined }, { amount_cents: null }, { amount_cents: "100" },
    { amount_cents: Number.NaN }, { amount_cents: Number.POSITIVE_INFINITY },
    { reason: "  " }, { reason: null }, { request_id: "" }, { request_id: undefined },
  ])("rejects invalid request %# without creating a refund", async (change) => {
    expect((await refundOrder(prepare(), { ...input, ...change } as never, ctx)).ok).toBe(false);
    expect(createRefund).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it.each([
    { status: "pending" }, { status: "failed" }, { status: "cancelled" }, { status: "refunded" },
    { stripe_payment_intent: null }, { stripe_payment_intent: "cs_test" }, { total_cents: 0 },
  ])("blocks ineligible payment %#", async (change) => {
    expect((await refundOrder(prepare(change), input, ctx)).ok).toBe(false);
    expect(createRefund).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("checks durable receipts, requests the full amount and records one confirmed Stripe refund", async () => {
    const response = await refundOrder(prepare(), input, ctx);
    expect(response.ok).toBe(true);
    expect(calls).toHaveLength(2);
    expect(calls[1]).toMatchObject({
      table: "audit_log", op: "select",
      filters: { action: "order.refund", entity_id: order.id, entity_type: "order", "metadata->>request_id": requestId },
    });
    expect(createRefund).toHaveBeenCalledExactlyOnceWith({
      amount: 4900, payment_intent: "pi_test", reason: "requested_by_customer",
      metadata: { store: "lace", request_id: requestId, order_number: order.order_number, reason: input.reason },
    }, { idempotencyKey: `lace:refund:${order.id}:${requestId}` });
    expect(rpc).toHaveBeenCalledExactlyOnceWith("record_order_refund", {
      p_intent: "pi_test", p_refund: "re_test", p_cents: 4900, p_currency: "usd",
      p_actor: ctx.actorLabel, p_reason: input.reason, p_request_id: requestId,
    });
    expect(sendRefundEmail).toHaveBeenCalledExactlyOnceWith({
      to: order.customer_email, firstName: "Luz", orderNumber: order.order_number, amountCents: 4900, isFull: true,
    });
  });

  it.each(["processing", "shipped", "delivered"])("uses confirmed cumulative status for %s", async (status) => {
    createRefund.mockResolvedValueOnce({ ...refund, amount: 125 });
    const response = await refundOrder(prepare({ status }), { ...input, amount_cents: 125 }, ctx);
    expect(response.ok).toBe(true);
    expect(sendRefundEmail).toHaveBeenCalledWith(expect.objectContaining({ amountCents: 125, isFull: true }));
  });

  it("prevents duplicate email on a Stripe replay and reuses the same key", async () => {
    const db = prepare();
    const partial = { ...input, amount_cents: 250 };
    createRefund.mockResolvedValue({ ...refund, amount: 250 });
    rpc.mockResolvedValueOnce({ data: { ...result, full: false } });
    rpc.mockResolvedValueOnce({ data: { ...result, full: false, duplicate: true } });
    expect((await refundOrder(db, partial, ctx)).ok).toBe(true);
    expect((await refundOrder(db, partial, ctx)).ok).toBe(true);
    expect(createRefund.mock.calls[0][1]).toEqual(createRefund.mock.calls[1][1]);
    expect(sendRefundEmail).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ isFull: false }));
  });

  it("recognizes a recorded request even after Stripe's idempotency window expires", async () => {
    const db = prepare({}, { data: { metadata: { simulated: false, stripe_refund_id: "re_test", amount_cents: 200 } } });
    expect((await refundOrder(db, { ...input, amount_cents: 200 }, ctx)).ok).toBe(true);
    expect((await refundOrder(db, input, ctx)).ok).toBe(false);
    expect(createRefund).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
    expect(sendRefundEmail).not.toHaveBeenCalled();
  });

  it("fails closed on a receipt read error", async () => {
    const db = prepare({}, { data: null, error: { message: "private" } });
    expect((await refundOrder(db, input, ctx)).ok).toBe(false);
    expect(createRefund).not.toHaveBeenCalled();
  });

  it.each([
    { status: "pending" }, { status: "failed" }, { status: "canceled" }, { status: "requires_action" },
    { status: null }, { amount: 1 }, { id: "" }, { currency: null },
    { payment_intent: "pi_other" }, { payment_intent: null },
  ])("does not record an unconfirmed or mismatched result %#", async (change) => {
    createRefund.mockResolvedValueOnce({ ...refund, ...change });
    expect((await refundOrder(prepare(), input, ctx)).ok).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
    expect(sendRefundEmail).not.toHaveBeenCalled();
  });

  it("does not expose Stripe errors", async () => {
    createRefund.mockRejectedValueOnce(new Error("private"));
    const response = await refundOrder(prepare(), input, ctx);
    expect(response.ok).toBe(false);
    expect(response.error).not.toContain("private");
    expect(rpc).not.toHaveBeenCalled();
    expect(sendRefundEmail).not.toHaveBeenCalled();
  });

  it.each([
    { data: null }, { data: { ...result, number: "OTHER" } }, { data: { ...result, full: null } },
    { data: { ...result, duplicate: null } }, { data: result, error: { message: "private" } },
  ])("warns when Stripe confirmed but the database didn't, case %#", async (reply) => {
    rpc.mockResolvedValueOnce(reply);
    const response = await refundOrder(prepare(), input, ctx);
    expect(response.ok).toBe(false);
    expect(response.error).toContain("Stripe confirmed");
    expect(response.error).not.toContain("private");
    expect(sendRefundEmail).not.toHaveBeenCalled();
  });
});

describe("assignMissionGift", () => {
  it("updates the gift, status='allocated', timestamps allocated_at", async () => {
    setup({
      updates: {
        mission_gifts: { data: { id: "gift-1" } },
      },
    });
    const r = await assignMissionGift(
      dbInstance as never,
      { gift_id: "gift-1", recipient_id: "rec-xyz" },
      ctx,
    );
    expect(r.ok).toBe(true);
    const update = findCall(calls, {
      table: "mission_gifts",
      op: "update",
    });
    expect(update?.payload).toMatchObject({
      recipient_id: "rec-xyz",
      status: "allocated",
    });
    expect((update?.payload as Record<string, unknown>).allocated_at).toEqual(
      expect.any(String),
    );
    expect(findCall(calls, { table: "audit_log", op: "insert" })?.payload)
      .toMatchObject({ action: "mission_gift.assign" });
  });
});

describe("markGiftDelivered", () => {
  it("updates the gift with status='delivered' and stores the story", async () => {
    setup({
      updates: {
        mission_gifts: { data: { id: "gift-1" } },
      },
    });
    const r = await markGiftDelivered(
      dbInstance as never,
      { gift_id: "gift-1", story: "47 women wore them at Sunday service." },
      ctx,
    );
    expect(r.ok).toBe(true);
    const update = findCall(calls, {
      table: "mission_gifts",
      op: "update",
    });
    expect(update?.payload).toMatchObject({
      status: "delivered",
      story: "47 women wore them at Sunday service.",
    });
    expect((update?.payload as Record<string, unknown>).delivered_at).toEqual(
      expect.any(String),
    );
  });
});

describe("tagCustomer", () => {
  it("reads existing tags, dedupes, writes back", async () => {
    setup({
      selects: {
        customers: { data: { id: "cust-1", tags: ["vip"] } },
      },
      // The update is awaited as a thenable without .select() on customers.
    });
    const r = await tagCustomer(
      dbInstance as never,
      { customer_id: "cust-1", tag: "centennial-buyer" },
      ctx,
    );
    expect(r.ok).toBe(true);
    const update = findCall(calls, { table: "customers", op: "update" });
    expect(update?.payload).toMatchObject({
      tags: ["vip", "centennial-buyer"],
    });
  });

  it("does not duplicate a tag that already exists", async () => {
    setup({
      selects: {
        customers: { data: { id: "cust-1", tags: ["vip"] } },
      },
    });
    await tagCustomer(
      dbInstance as never,
      { customer_id: "cust-1", tag: "vip" },
      ctx,
    );
    const update = findCall(calls, { table: "customers", op: "update" });
    expect(update?.payload).toMatchObject({ tags: ["vip"] });
  });
});
