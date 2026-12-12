import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

const { getLaceDb, constructEvent, listLineItems, retrieveIntent, sendEmail, revalidatePath } = vi.hoisted(() => ({
  getLaceDb: vi.fn(), constructEvent: vi.fn(), listLineItems: vi.fn(),
  retrieveIntent: vi.fn(), sendEmail: vi.fn(), revalidatePath: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ getLaceDb }));
vi.mock("@/lib/email", () => ({ sendEmail }));
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("stripe", () => ({
  default: class MockStripe {
    webhooks = { constructEvent };
    paymentIntents = { retrieve: retrieveIntent };
    checkout = { sessions: { listLineItems } };
  },
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

function send(type: string, payment_status: string, store = "lace") {
  vi.stubEnv("STRIPE_SECRET_KEY", "mock");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", "mock");
  const session = {
    id: "cs_test_order", mode: "payment", status: "complete", metadata: { store },
    payment_status, customer_email: "test@example.test",
    amount_total: 9800, amount_subtotal: 9800,
  };
  constructEvent.mockReturnValue({ type, data: { object: session } });
  return POST(new NextRequest("https://store.example/api/webhook", {
    method: "POST", body: "mock", headers: { "stripe-signature": "mock" },
  }));
}

describe("Stripe Checkout delivery", () => {
  it("never reaches Stripe or the database when signature verification fails", async () => {
    constructEvent.mockImplementationOnce(() => { throw new Error("invalid"); });
    expect((await send("checkout.session.completed", "paid")).status).toBe(400);
    expect(getLaceDb).not.toHaveBeenCalled();
    expect(listLineItems).not.toHaveBeenCalled();
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("waits for payment, ignores unrelated shops and retries a paid event if storage is offline", async () => {
    expect((await send("checkout.session.completed", "unpaid")).status).toBe(200);
    expect((await send("checkout.session.completed", "paid", "other")).status).toBe(200);
    expect(getLaceDb).not.toHaveBeenCalled();
    expect((await send("checkout.session.async_payment_succeeded", "paid")).status).toBe(503);
    expect(getLaceDb).toHaveBeenCalledTimes(1);
    expect(listLineItems).not.toHaveBeenCalled();
  });

  it("fetches all lines before the write and sends one availability-aware receipt on retries", async () => {
    const item = { id: "li_first", quantity: 1, price: { unit_amount: 4900 } };
    const second = { ...item, id: "li_second" };
    listLineItems
      .mockResolvedValueOnce({ data: [item], has_more: true })
      .mockResolvedValueOnce({ data: [second], has_more: false })
      .mockResolvedValueOnce({ data: [item, second], has_more: false });
    const result = { order_id: "order-1", duplicate: false, inventory_issues: [{ shortfall: 1 }] };
    const rpc = vi.fn().mockResolvedValueOnce({ data: result })
      .mockResolvedValueOnce({ data: { ...result, duplicate: true } });
    getLaceDb.mockReturnValue({ rpc });
    expect((await send("checkout.session.async_payment_succeeded", "paid")).status).toBe(200);
    expect((await send("checkout.session.completed", "paid")).status).toBe(200);
    expect(listLineItems.mock.calls[1][1].starting_after).toBe("li_first");
    expect(rpc).toHaveBeenCalledTimes(2);
    expect(rpc.mock.calls[0][1].p_items).toHaveLength(2);
    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(sendEmail.mock.calls[0][0].text).toContain("confirm availability");
    expect(revalidatePath).toHaveBeenCalledWith("/shop");
  });
});

describe("Successful refund reconciliation", () => {
  const refund = { id: "re_1", amount: 1200, currency: "usd", payment_intent: "pi_1", status: "succeeded" };
  it("ignores pending, then reconciles a successful update by payment intent", async () => {
    constructEvent.mockReturnValueOnce({ type: "refund.created", data: { object: { ...refund, status: "pending" } } });
    expect((await send("refund.created","")).status).toBe(200);
    expect(getLaceDb).not.toHaveBeenCalled();
    const rpc = vi.fn().mockResolvedValue({ data: { number: "LL-1", duplicate: false, full: false } });
    getLaceDb.mockReturnValue({ rpc });
    constructEvent.mockReturnValueOnce({ type: "refund.updated", data: { object: {
      ...refund, metadata: { store: "lace", request_id: "test-attempt" },
    } } });
    expect((await send("refund.updated","")).status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("record_order_refund", {
      p_intent: "pi_1", p_refund: "re_1", p_cents: 1200, p_currency: "usd",
      p_actor: null, p_reason: null, p_request_id: "test-attempt",
    });
    expect(revalidatePath).toHaveBeenCalledWith("/admin/books");
    expect(sendEmail).not.toHaveBeenCalled();
  });
  it("requests a retry on failure or out-of-order events and ignores other stores", async () => {
    getLaceDb.mockReturnValue({ rpc: vi.fn().mockResolvedValueOnce({ error: { code: "failed" } }).mockResolvedValue({ data: null }) });
    retrieveIntent.mockResolvedValueOnce({ metadata: { store: "lace" } }).mockResolvedValue({ metadata: {} });
    for (const status of [503, 503, 200]) {
      constructEvent.mockReturnValueOnce({ type: "refund.created", data: { object: refund } });
      expect((await send("refund.created","")).status).toBe(status);
    }
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
