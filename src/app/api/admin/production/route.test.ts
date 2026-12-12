import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { readProduction } from "@/lib/lace/production-data";
import { makeSpec, updateSample } from "@/lib/lace/production";
import { POST } from "./route";

const { actor, db, rpc, from } = vi.hoisted(() => ({
  actor: vi.fn(), db: vi.fn(), rpc: vi.fn(), from: vi.fn(),
}));
vi.mock("@/lib/admin-auth", () => ({ getAdminActor: actor, getAdminActorFromCookies: actor }));
vi.mock("@/lib/db", () => ({ isLaceDbConfigured: () => !!db(), getLaceDb: db }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
const request = (body: unknown) => new NextRequest("https://example.test/api/admin/production", {
  method: "POST", body: JSON.stringify(body),
});
const sample = {
  type: "save", revision: 0, id: "8bf9911f-c892-4c66-aadd-6ad3633677ff",
  spec: { ...makeSpec("essentials"), title: "Everyday", material: "White lace" },
} as const;
const initial = updateSample([], sample)!;
const owner = { id: "owner-id", role: "owner" };

beforeEach(() => {
  vi.resetAllMocks();
  actor.mockResolvedValue(owner);
  db.mockReturnValue({ rpc, from });
  rpc.mockResolvedValue({ data: initial, error: null });
});

describe("Owner production access", () => {
  it.each([
    [null, 401], [{ role: "viewer" }, 403], [{ role: "staff" }, 403], [{ role: "owner", id: "demo" }, 403],
  ] as const)("denies %j before any private reads or writes", async (user, code) => {
    actor.mockResolvedValue(user);
    expect(await readProduction()).toBeNull();
    expect((await POST(request(sample))).status).toBe(code);
    expect(from).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("accepts only valid actions and identifies the owner server-side", async () => {
    expect((await POST(request({ ...sample, actor_id: "wrong" }))).status).toBe(400);
    expect((await POST(request({ type: "approve", id: sample.id, revision: 1 }))).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
    expect((await POST(request(sample))).status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("record_production", { p_action: sample, p_actor_id: owner.id });
  });

  it("rejects conflicts and malformed responses without reporting success", async () => {
    for (const [code, status] of [["LC409", 409], ["23505", 409], ["42501", 403], ["23514", 400], ["50000", 503]]) {
      rpc.mockResolvedValueOnce({ error: { code }, data: null });
      expect((await POST(request(sample))).status).toBe(status);
    }
    rpc.mockResolvedValueOnce({ data: { ...initial, revision: 3 } });
    expect((await POST(request(sample))).status).toBe(503);
  });

  it("only supplies the example register when disconnected", async () => {
    db.mockReturnValue(null);
    expect(await readProduction()).toMatchObject({ demo: true, batches: [{ stage: "sample" }] });
    expect((await POST(request(sample))).status).toBe(503);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("reads only names from suppliers and rejects incomplete live records", async () => {
    const select = vi.fn();
    from.mockImplementation((table: string) => ({
      select(cols: string) { select(table, cols); return this; },
      order() { return this; },
      range() { return { data: table === "suppliers" ? [{ name: "Maker", id: "1" }] : [initial], count: 1 }; },
    }));
    expect(await readProduction()).toEqual({ demo: false, batches: [initial], suppliers: ["Maker"] });
    expect(select).toHaveBeenCalledWith("suppliers", "id,name");
    from.mockImplementation(() => ({
      select() { return this; }, order() { return this; }, range() { return { count: 1, data: [] }; },
    }));
    await expect(readProduction()).rejects.toThrow(/production register/);
  });
});
