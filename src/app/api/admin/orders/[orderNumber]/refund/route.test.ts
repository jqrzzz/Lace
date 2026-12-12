import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { makeMockDb } from "@/test/supabase-mock";
import { POST } from "./route";

const { actor, database, rpc, create } = vi.hoisted(() => ({
  actor: vi.fn(), database: vi.fn(), rpc: vi.fn(), create: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/admin-auth", () => ({ getAdminActor: actor, actorLabel: () => "Owner" }));
vi.mock("@/lib/db", () => ({ getLaceDb: database }));
vi.mock("@/lib/email", () => ({ sendRefundEmail: vi.fn() }));
vi.mock("stripe", () => ({
  default: class MockStripe {
    refunds = { create };
  },
}));

const number = "LL-2026-1042";
const input = { reason: " Requested return ", request_id: "43930df6-9c60-4038-8c93-17f9f7d05abf" };
const submit = (body: unknown) => POST(
  new NextRequest(`https://example.test/api/admin/orders/${number}/refund`, {
    method: "POST", body: typeof body === "string" ? body : JSON.stringify(body),
  }),
  { params: Promise.resolve({ orderNumber: number }) },
);

beforeEach(() => {
  vi.stubEnv("STRIPE_SECRET_KEY", "mock");
  const { db } = makeMockDb({ selects: { orders: { data: {
    id: "order-1", order_number: number, stripe_payment_intent: "pi_test", total_cents: 4900, status: "paid",
  } } } });
  actor.mockResolvedValue({ id: "owner-1", role: "owner" });
  database.mockReturnValue({ ...(db as object), rpc });
  rpc.mockResolvedValue({ data: { number, duplicate: false, full: true } });
  create.mockResolvedValue({ id: "re_test", status: "succeeded", amount: 4900, currency: "usd", payment_intent: "pi_test" });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

describe("owner refund API", () => {
  it.each([
    [null, 401], [{ role: "staff" }, 403], [{ role: "viewer" }, 403], [{ role: "owner", id: "demo" }, 403],
  ] as const)("denies %j", async (user, status) => {
    actor.mockResolvedValueOnce(user);
    expect((await submit({ ...input, role: "owner" })).status).toBe(status);
    expect(database).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });

  it.each([
    "{", null, {}, { reason: "reason only" }, { ...input, request_id: "bad" },
    { ...input, reason: 123 }, { ...input, reason: " " }, { ...input, amount_cents: "99" },
    { ...input, amount_cents: null }, { ...input, amount_cents: 0 }, { ...input, amount_cents: 2.3 },
    { ...input, amount_cents: -1 }, { ...input, amount_cents: true },
  ])("blocks invalid input without defaulting to a full refund, case %#", async (body) => {
    expect((await submit(body)).status).toBe(400);
    expect(create).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each([undefined, 250])("passes the stable request and the intended amount %s", async (amount) => {
    const cents = amount ?? 4900;
    create.mockResolvedValueOnce({ id: "re_test", status: "succeeded", amount: cents, currency: "usd", payment_intent: "pi_test" });
    const response = await submit({ ...input, amount_cents: amount, order_number: "WRONG", actor: "Spoofed" });
    expect(response.status).toBe(200);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ amount: cents }),
      { idempotencyKey: `lace:refund:order-1:${input.request_id}` });
    expect(rpc).toHaveBeenCalledWith("record_order_refund", expect.objectContaining({
      p_request_id: input.request_id, p_actor: "Owner", p_reason: "Requested return", p_cents: cents,
    }));
    expect(revalidatePath).toHaveBeenCalledWith(`/admin/orders/${number}`);
    expect(revalidatePath).toHaveBeenCalledWith("/admin/books");
  });

  it("does not report success if persistence fails", async () => {
    rpc.mockResolvedValueOnce({ error: { message: "sensitive" } });
    const response = await submit(input);
    expect(response.ok).toBe(false);
    expect(await response.text()).not.toContain("sensitive");
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("does not contact Stripe without a database", async () => {
    database.mockReturnValueOnce(null);
    expect((await submit(input)).status).toBe(503);
    expect(create).not.toHaveBeenCalled();
  });
});
