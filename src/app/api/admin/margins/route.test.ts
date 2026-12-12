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
const variant = "22222222-2222-4222-8222-222222222222";
const values = {
  supply_cents: 1375, labor_cents: 520, packaging_cents: 125, postage_cents: 555,
  gift_cents: 950, fixed_fee_cents: 30, fee_bps: 290, target_bps: 3000,
};
const card = { variant, values, revision: 0 };
const save = (body: unknown) => POST(new NextRequest("https://example.test/api/admin/margins", {
  method: "POST", body: typeof body === "string" ? body : JSON.stringify(body),
}));

beforeEach(() => {
  vi.resetAllMocks();
  actor.mockResolvedValue(owner);
  database.mockReturnValue({ rpc });
  rpc.mockResolvedValue({ data: 1, error: null });
});

describe("private margin assumptions", () => {
  it.each([
    [null, 401], [{ id: "other", role: "viewer" }, 403], [{ id: "other", role: "staff" }, 403],
    [{ id: "demo", role: "owner" }, 403],
  ] as const)("rejects %j before accessing private costs", async (user, status) => {
    actor.mockResolvedValueOnce(user);
    expect((await save({ ...card, p_actor: owner.id, role: "owner" })).status).toBe(status);
    expect(database).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each([
    "{", null, {}, { ...card, variant: "SAMPLE-IVORY" }, { ...card, revision: "0" },
    { ...card, revision: -1 }, { ...card, revision: 1.5 }, { ...card, revision: 2147483647 },
    { ...card, values: { ...values, labor_cents: undefined } },
    { ...card, values: { ...values, gift_cents: -1 } },
    { ...card, values: { ...values, supply_cents: 100000000 } },
    { ...card, values: { ...values, packaging_cents: 100.5 } },
    { ...card, values: { ...values, fee_bps: "290" } },
    { ...card, values: { ...values, target_bps: 9710 } },
  ])("rejects invalid cost card %# before making a write", async (body) => {
    expect((await save(body)).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each([0, 4])("sends only the authenticated actor, color, revision %i and planning inputs", async (revision) => {
    rpc.mockResolvedValueOnce({ data: revision + 1, error: null });
    const response = await save({
      ...card, revision, actor_id: variant, p_actor: variant, price_cents: 1,
      values: { ...values, price_cents: 1, updated_by: variant, revision: 27 },
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, data: { revision: revision + 1 } });
    expect(rpc).toHaveBeenCalledExactlyOnceWith("save_variant_costs", {
      p_actor: owner.id, p_variant: variant, p_revision: revision, p_values: values,
    });
    expect(revalidatePath).toHaveBeenCalledExactlyOnceWith("/admin/margins");
  });

  it("refuses to simulate a save with no database", async () => {
    database.mockReturnValueOnce(null);
    expect((await save(card)).status).toBe(503);
    expect(rpc).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it.each([["42501", 403], ["P0002", 409], ["23503", 409], ["UNKNOWN", 503]] as const)(
    "handles %s without disclosing private costs", async (code, status) => {
      rpc.mockResolvedValueOnce({ data: null, error: { code, message: "sensitive details" } });
      const response = await save(card);
      expect(response.status).toBe(status);
      expect(await response.text()).not.toContain("sensitive details");
      expect(revalidatePath).not.toHaveBeenCalled();
    },
  );

  it("does not claim success for an unexpected saved revision", async () => {
    rpc.mockResolvedValueOnce({ data: 7, error: null });
    expect((await save(card)).status).toBe(503);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
