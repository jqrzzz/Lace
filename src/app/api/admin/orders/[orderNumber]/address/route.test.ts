import { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import { POST } from "./route";

const { actor, rpc, refresh } = vi.hoisted(() => ({ actor: vi.fn(), rpc: vi.fn(), refresh: vi.fn() }));
vi.mock("@/lib/db", () => ({ getLaceDb: () => ({ rpc }) }));
vi.mock("@/lib/admin-auth", () => ({ getAdminActor: actor }));
vi.mock("next/cache", () => ({ revalidatePath: refresh }));

const previous = { line1: "100 Sample Street", country: "US" };
const address = { ...previous, name: " Sample Recipient ", city: "Example", state: "ca", zip: "90210-0001" };
const body = { address, previous, reviewed: true };
function submit(value: unknown = body) {
  return POST(new NextRequest("https://test.invalid", { method: "POST", body: JSON.stringify(value) }),
    { params: Promise.resolve({ orderNumber: "LL-2026-1001" }) });
}

beforeEach(() => {
  vi.resetAllMocks();
  actor.mockResolvedValue({ id: "a", role: "owner" });
  rpc.mockResolvedValue({ data: true, error: null });
});

it("requires an authenticated owner", async () => {
  actor.mockResolvedValueOnce(null).mockResolvedValueOnce({ role: "staff" });
  expect((await submit()).status).toBe(401);
  expect((await submit()).status).toBe(403);
  expect(rpc).not.toHaveBeenCalled();
});

it("requires a snapshot and confirmation and rejects malformed fields", async () => {
  for (const invalid of [null, { ...body, reviewed: false }, { ...body, previous: undefined },
    ...[{ name: " " }, { city: "A\nB" }, { line1: "a".repeat(121) }, { state: "ZZ" }, { country: "CA" },
      { zip: "123" }, { line2: 4 }, { email: "private" }].map(change => ({ ...body, address: { ...address, ...change } }))]) {
    expect((await submit(invalid)).status).toBe(400);
  }
  expect(rpc).not.toHaveBeenCalled();
});

it("submits the original snapshot and normalized destination without returning personal data", async () => {
  expect(await (await submit()).json()).toEqual({ ok: true, data: { saved: true } });
  expect(rpc).toHaveBeenCalledWith("correct_shipping_address", {
    p_actor: "a", p_number: "LL-2026-1001", p_previous: previous,
    p_address: { ...address, line2: null, state: "CA", name: "Sample Recipient" },
  });
  expect(refresh).toHaveBeenCalledWith("/admin/shipping");
});

it("reports stale writes or missing confirmation without exposing DB errors", async () => {
  rpc.mockResolvedValueOnce({ error: { code: "LC409", message: "private" } }).mockResolvedValueOnce({ data: null });
  const res = await submit({ ...body, previous: null });
  expect(res.status).toBe(409);
  expect(await res.text()).not.toContain("private");
  expect((await submit()).status).toBe(500);
  expect(refresh).not.toHaveBeenCalled();
});
