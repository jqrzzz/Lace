import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

const { getLaceDb, constructEvent } = vi.hoisted(() => ({
  getLaceDb: vi.fn(), constructEvent: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ getLaceDb }));
vi.mock("stripe", () => ({
  default: class MockStripe {
    webhooks = { constructEvent };
  },
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

function send(type: string, payment_status: string) {
  vi.stubEnv("STRIPE_SECRET_KEY", "mock");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", "mock");
  constructEvent.mockReturnValue({ type, data: { object: { payment_status } } });
  return POST(new NextRequest("https://store.example/api/webhook", {
    method: "POST", body: "mock", headers: { "stripe-signature": "mock" },
  }));
}

describe("delayed checkout payments", () => {
  it("waits for payment before storing an order and asks for retry if storage is offline", async () => {
    const pending = await send("checkout.session.completed", "unpaid");
    expect(pending.status).toBe(200);
    expect(getLaceDb).not.toHaveBeenCalled();
    const paid = await send("checkout.session.async_payment_succeeded", "paid");
    expect(paid.status).toBe(503);
    expect(getLaceDb).toHaveBeenCalledTimes(1);
  });
});
