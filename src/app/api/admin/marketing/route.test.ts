import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { compose } from "@/lib/lace/marketing";
import { POST } from "./route";

const mocks = vi.hoisted(() => ({auth: vi.fn(), db: vi.fn(), rpc: vi.fn(), revalidate: vi.fn()}));
vi.mock("next/cache", () => ({revalidatePath: mocks.revalidate}));
vi.mock("@/lib/admin-auth", () => ({getAdminActor: mocks.auth}));
vi.mock("@/lib/db", () => ({getLaceDb: mocks.db}));

const id = "b3e7dc11-8c37-49c1-804e-7b1129f85477";
const item = compose(id, "2028-02-29", "Traveler", "Email");
function post(value: unknown = item) {
  return POST(new NextRequest("https://example.org/api/admin/marketing", {method: "POST", body: JSON.stringify(value)}));
}

describe("private campaign API", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.auth.mockResolvedValue({role: "owner", id: "verified"});
    mocks.db.mockReturnValue({rpc: mocks.rpc});
  });
  it("rejects unauthenticated, demo, and non-owner access before reading data", async () => {
    mocks.auth.mockResolvedValueOnce(null);
    expect((await post()).status).toBe(401);
    for (const actor of [{role: "owner", id: "demo"}, {role: "staff"}, {role: "viewer"}]) {
      mocks.auth.mockResolvedValueOnce(actor);
      expect((await post()).status).toBe(403);
    }
    expect(mocks.db).not.toHaveBeenCalled();
  });
  it("never accepts identity, recipients or direct approval on creation", async () => {
    for (const extra of [{ owner_id: "other" }, { recipients: [] }, { stage: "approved" }]) {
      expect((await post({...item,...extra})).status).toBe(400);
    }
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("binds only the authenticated owner and returns a narrow save receipt", async () => {
    mocks.rpc.mockResolvedValue({data: {id, revision: 1, ignored: true}});
    const res = await post();
    expect(await res.json()).toEqual({ok: true, data: {id, revision: 1}});
    expect(mocks.rpc).toHaveBeenCalledWith("save_campaign", {p_owner: "verified", p_item: item});
    expect(mocks.revalidate).toHaveBeenCalledWith("/admin/marketing");
  });
  it("surfaces conflicts, revoked access and connection failures safely", async () => {
    for (const [code,status] of [["LC409",409],["42501",403],["other",503]]) {
      mocks.rpc.mockResolvedValueOnce({error: {code, message: "private database info"}});
      const res = await post();
      expect(res.status).toBe(status);
      expect(await res.text()).not.toContain("private database info");
    }
    mocks.rpc.mockResolvedValueOnce({data: {id, revision: 4}});
    expect((await post()).status).toBe(503);
    mocks.db.mockReturnValueOnce(null);
    expect((await post()).status).toBe(503);
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });
});
