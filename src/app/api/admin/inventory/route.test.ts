import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { POST } from "./route";

const { actor, database, rpc } = vi.hoisted(() => ({
  actor: vi.fn(), database: vi.fn(), rpc: vi.fn(),
}));
vi.mock("@/lib/admin-auth", () => ({ getAdminActor: actor }));
vi.mock("@/lib/db", () => ({ getLaceDb: database }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const owner = { id: "11111111-1111-4111-8111-111111111111", role: "owner" };
const order = "22222222-2222-4222-8222-222222222222";
const line = "33333333-3333-4333-8333-333333333333";
const variant = "44444444-4444-4444-8444-444444444444";
const hold = { order, matches: { [line]: variant }, confirmed: true };
const release = (body: unknown) => POST(new NextRequest("https://example.test/api/admin/inventory", {
  method: "POST", body: typeof body === "string" ? body : JSON.stringify(body),
}));

beforeEach(() => {
  vi.resetAllMocks();
  actor.mockResolvedValue(owner);
  database.mockReturnValue({ rpc });
  rpc.mockResolvedValue({ data: "LL-2026-1000", error: null });
});

describe("stock hold release", () => {
  it.each([
    [null, 401], [{ id: "other", role: "viewer" }, 403], [{ id: "other", role: "staff" }, 403],
    [{ id: "demo", role: "owner" }, 403],
  ] as const)("blocks %j even with an owner's ID in the request", async (user, status) => {
    actor.mockResolvedValueOnce(user);
    expect((await release({ ...hold, p_actor: owner.id, role: "owner" })).status).toBe(status);
    expect(database).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each([
    "{", null, {}, { ...hold, confirmed: undefined }, { ...hold, confirmed: "true" },
    { ...hold, confirmed: false }, { ...hold, order: "LL-2026-1000" },
    { ...hold, matches: null }, { ...hold, matches: [] }, { ...hold, matches: "yes" },
    { ...hold, matches: { ...hold.matches, quantity: variant } },
    { ...hold, matches: { [line]: "SAMPLE-BLUE" } },
    { ...hold, matches: { [line]: { variant, quantity: 1 } } },
  ])("requires explicit confirmation and an item-to-color UUID map, case %#", async (body) => {
    expect((await release(body)).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each([{}, hold.matches])("uses one allocation for %j without trusting submitted stock or actor", async (matches) => {
    const response = await release({
      ...hold, matches, p_actor: variant, actor_id: variant, status: "shipped", stock: 22, quantity: 2,
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, data: { number: "LL-2026-1000" } });
    expect(rpc).toHaveBeenCalledExactlyOnceWith("allocate_held_order", {
      p_actor: owner.id, p_order: order, p_matches: matches,
    });
    for (const path of ["/admin/inventory", "/admin/shipping", "/admin/orders", "/admin/products", "/shop"]) {
      expect(revalidatePath).toHaveBeenCalledWith(path);
    }
    expect(revalidatePath).toHaveBeenCalledWith("/admin/orders/[orderNumber]", "page");
    expect(revalidatePath).toHaveBeenCalledWith("/product/[slug]", "page");
  });

  it("leaves stock untouched when the database is unavailable", async () => {
    database.mockReturnValueOnce(null);
    expect((await release(hold)).status).toBe(503);
    expect(rpc).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each([["42501", 403], ["LC409", 409], ["P0002", 409], ["UNKNOWN", 503]] as const)(
    "handles %s without confirming an allocation or exposing database details", async (code, status) => {
      rpc.mockResolvedValueOnce({ data: null, error: { code, message: "sensitive details" } });
      const response = await release(hold);
      expect(response.status).toBe(status);
      expect(await response.text()).not.toContain("sensitive details");
      expect(revalidatePath).not.toHaveBeenCalled();
    },
  );

  it("requires an order number from the database before confirming release", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: null });
    expect((await release(hold)).status).toBe(503);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
