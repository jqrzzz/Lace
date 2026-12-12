import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

const { actor, rpc } = vi.hoisted(() => ({ actor: vi.fn(), rpc: vi.fn() }));
vi.mock("@/lib/admin-auth", () => ({ getAdminActor: actor }));
vi.mock("@/lib/db", () => ({ getLaceDb: () => ({ rpc }) }));

const id = "cb36eb0f-b609-4bfd-b0cb-f370436afa6e";
const input = { decision: "verify", revision: 0, confirmed: true, reference: "LOG-123" };
const post = (body: unknown) => POST(new NextRequest("https://example.test", {
  method: "POST", body: JSON.stringify(body),
}), { params: Promise.resolve({ id }) });

beforeEach(() => { actor.mockReset().mockResolvedValue({ id: "owner", role: "owner" }); rpc.mockReset(); });

it("rejects non-owner review requests and does not accept a submitted actor", async () => {
  actor.mockResolvedValueOnce(null);
  expect((await post(input)).status).toBe(401);
  for (const role of ["viewer", "staff"]) {
    actor.mockResolvedValueOnce({ role, id: "x" });
    expect((await post(input)).status).toBe(403);
  }
  expect((await post({ ...input, actor: "fake" })).status).toBe(400);
  expect(rpc).not.toHaveBeenCalled();
});

it("lets staff dispatch an assigned shipment only", async () => {
  actor.mockResolvedValue({ role: "staff", id: "staff" });
  rpc.mockResolvedValue({ data: { dispatched: true }, error: null });
  expect((await post({ decision: "dispatch", revision: 0 })).status).toBe(200);
  expect(rpc).toHaveBeenCalledWith("record_mission_decision", expect.objectContaining({ p_actor: "staff", p_decision: "dispatch", p_gift: id }));
});

it("preserves stale-write failures and suppresses database details", async () => {
  rpc.mockResolvedValue({ error: { code: "LC409", message: "private text" } });
  const response = await post(input);
  expect(response.status).toBe(409);
  expect(await response.text()).not.toContain("private text");
});
