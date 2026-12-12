import { NextRequest } from "next/server";
import { beforeEach, afterEach, expect, it, vi, describe } from "vitest";
import { GET as openapi } from "./openapi.json/route";
import { GET as report } from "./v1/[report]/route";
import { POST as draft } from "./v1/drafts/route";
import { GET as brief } from "../admin/brief-export/route";
import { StudioDraftConflict } from "@/lib/studio/follow-ups";

const db = vi.hoisted(() => ({
  actor: vi.fn(), authorization: vi.fn(), configured: vi.fn(), operations: vi.fn(),
  counts: vi.fn(), sales: vi.fn(), restock: vi.fn(), queue: vi.fn(),
}));
vi.mock("@/lib/admin-auth", () => ({ getAdminActor: db.actor }));
vi.mock("@/lib/db", () => ({ isLaceDbConfigured: db.configured }));
vi.mock("@/lib/studio/access", () => ({ authorizeStudio: db.authorization }));
vi.mock("@/lib/lace/operations-brief", () => ({ getOperationsBrief: db.operations }));
vi.mock("@/lib/lace/overview", () => ({ getWorkCounts: db.counts, getSalesReport: db.sales }));
vi.mock("@/lib/lace/replenishment-data", () => ({ getRestockPlan: db.restock }));
vi.mock("@/lib/studio/follow-ups", async (original) => ({
  ...await original<typeof import("@/lib/studio/follow-ups")>(), queueStudioDraft: db.queue,
}));

const root = "https://inbound.example.test/api/studio/";
const read = (name: string, query = "") => report(new Request(root + "v1/" + name + query), { params: Promise.resolve({ report: name }) });
const exportBrief = (reports: string) => brief(new NextRequest(root + "?reports=" + reports));
const schema = (query = "") => openapi(new Request(root + "openapi.json" + query));
const input = { requestId: "lace-test-1", topic: "partner", title: "Contact a community", details: "Confirm design permission." };
const propose = (value: unknown) => draft(new Request(root + "v1/drafts", {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(value),
}));
const at = "2026-04-12T12:00:00.000Z";
const operations = {
  asOf: at, demo: false,
  shipping: { count: 10, oldest: [{ number: "LL-private", issues: ["private"] }] },
  stock: { low: 3, outOfStock: 1, alerts: [{ sku: "private" }] },
  giving: { pendingGifts: 1, pendingVeils: 3, assignedGifts: 2, assignedVeils: 4, community: "private" },
};
const item = { sku: "LL-GR-1", stock: 0, threshold: 2, sold: 8, held: 1, inbound: 3, target: 6, suggested: 4, cost: "private" };
const restock = {
  asOf: at, demo: false, windowDays: 28, safetyDays: 7, leadDays: 14,
  activeSkus: 1, skusToOrder: 1, suggestedUnits: 4, unmatchedHolds: 0, truncated: false, items: [item],
};
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
  db.actor.mockResolvedValue({ id: "owner", role: "owner" });
  db.authorization.mockResolvedValue({ ok: true, ownerId: "owner", keyId: "app" });
  db.configured.mockReturnValue(true);
  db.operations.mockResolvedValue(operations);
  db.counts.mockResolvedValue({ approvals: 1, messages: 2, traveler: 1, note: "private" });
  db.restock.mockResolvedValue(restock);
  db.sales.mockResolvedValue(Array.from({ length: 14 }, (_, i) => ({
    day: new Date(Date.UTC(2026, 3, i + 1)).toISOString().slice(0,10),
    new_orders: 2, revenue_cents: i < 7 ? 2500 : 1000,
  })));
});
afterEach(() => { vi.resetAllMocks(); vi.unstubAllEnvs(); });

describe("Studio v1", () => {
  it.each(["operations", "restock", "sales"])("authorizes %s independently and never returns source columns", async name => {
    const result = await read(name);
    expect(db.authorization).toHaveBeenCalledWith(expect.any(Request), name);
    expect(result.headers.get("Cache-Control")).toContain("no-store");
    expect(result.status).toBe(200);
    const data = await result.json();
    expect(JSON.stringify(data)).not.toMatch(/private|alerts|community|cost/);
    if (name === "operations") expect(data.shipping).toEqual({ awaitingShipment: 10, oldestChecked: 1, needReviewInSample: 1 });
    if (name === "sales") expect(data).toMatchObject({ salesChangeCents: -10500, current: { ordersPlaced: 14, salesCents: 7000 } });
    if (name === "restock") expect(data.items[0].suggested).toBe(4);
  });
  it.each([401, 403, 429, 503])("stops reads and drafts after %i", async status => {
    db.authorization.mockResolvedValue({ ok: false, status });
    const res = await read("operations");
    expect(res.status).toBe(status);
    expect((await propose(input)).status).toBe(status);
    expect(db.operations).not.toHaveBeenCalled();
    expect(db.queue).not.toHaveBeenCalled();
    if (status === 429) expect(res.headers.get("Retry-After")).toBe("60");
    if (status === 401) expect(res.headers.get("WWW-Authenticate")).toMatch(/Bearer/);
  });
  it("rejects unknown paths and query parameters", async () => {
    expect((await read("list_customers")).status).toBe(404);
    expect((await read("operations", "?demo=true")).status).toBe(400);
    expect(db.operations).not.toHaveBeenCalled();
  });
  it("rejects unavailable, mislabeled or malformed reports", async () => {
    db.restock.mockResolvedValue({ ...restock, items: [{ ...item, sku: "bad\ntext" }] });
    expect((await read("restock")).status).toBe(503);
    db.operations.mockResolvedValue({ ...operations, demo: true });
    expect((await read("operations")).status).toBe(503);
    db.sales.mockResolvedValue([]);
    expect((await read("sales")).status).toBe(503);
    db.configured.mockReturnValue(false);
    expect((await read("sales")).status).toBe(503);
    expect(db.sales).toHaveBeenCalledTimes(1);
  });
  it("accepts only review drafts, binds the owner from access and reports collisions", async () => {
    expect((await propose({ ...input, details: "lace_sk_123456abcdef_" + "q".repeat(43) })).status).toBe(400);
    expect((await propose({ ...input, ownerId: "wrong" })).status).toBe(400);
    expect((await propose({ ...input, status: "todo" })).status).toBe(400);
    expect((await propose({ ...input, details: "x".repeat(18000) })).status).toBe(413);
    expect(db.queue).not.toHaveBeenCalled();
    db.queue.mockResolvedValue({ id: "row", duplicate: true, other: "private" });
    expect(await (await propose(input)).json()).toEqual({ id: "row", duplicate: true, effect: "draft_only" });
    expect(db.authorization).toHaveBeenCalledWith(expect.any(Request), "drafts");
    expect(db.queue).toHaveBeenCalledWith({ ownerId: "owner", keyId: "app", input: { ...input, dueOn: null } });
    db.queue.mockRejectedValueOnce(new StudioDraftConflict()).mockRejectedValueOnce(Error("database detail"));
    expect((await propose(input)).status).toBe(409);
    const failed = await propose(input);
    expect(failed.status).toBe(503);
    expect(await failed.text()).not.toContain("database detail");
  });
});

describe("GPT Action schema", () => {
  it.each(["", "http://test.shop", "https://test.shop/path", "https://user@test.shop"])("keeps an invalid destination inert (%s)", async site => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", site);
    const data = await schema().json();
    expect(data.servers).toEqual([{ url: "https://studio.example.invalid" }]);
    expect(data.security).toEqual([{ studioKey: [] }]);
    expect(Object.keys(data.paths)).toHaveLength(3);
    for (const path of Object.values(data.paths) as object[]) expect(Object.keys(path)).toEqual(["get"]);
  });
  it("only adds a consequential draft action by opt-in and ignores the requesting origin", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.test/");
    const data = await schema("?scopes=sales,drafts").json();
    expect(data.servers).toEqual([{ url: "https://example.test" }]);
    expect(Object.keys(data.paths)).toEqual(["/api/studio/v1/sales", "/api/studio/v1/drafts"]);
    const post = data.paths["/api/studio/v1/drafts"].post;
    expect(post["x-openai-isConsequential"]).toBe(true);
    expect(post.requestBody.content["application/json"].schema.properties.topic.enum).toContain("traveler");
    expect(db.authorization).not.toHaveBeenCalled();
  });
  it.each(["scopes=", "scopes=operations,operations", "scopes=orders", "scopes=sales&scopes=drafts"])("rejects invalid scope selectors (%s)", query => {
    expect(schema("?" + query).status).toBe(400);
  });
});

describe("Owner brief", () => {
  it.each(["staff", "viewer", null])("requires an owner before reading reports (%s)", async role => {
    db.actor.mockResolvedValue(role ? { role, id: "user" } : null);
    expect((await exportBrief("operations")).status).toBe(role ? 403 : 401);
    expect(db.operations).not.toHaveBeenCalled();
  });
  it("includes selected verified figures, labels missing sections and excludes private fields", async () => {
    db.counts.mockRejectedValue(Error("private"));
    const res = await exportBrief("operations,sales");
    expect(res.headers.get("cache-control")).toContain("no-store");
    const { data } = await res.json();
    expect(data.partial).toBe(true);
    expect(data.text).toContain("$70.00");
    expect(data.text).toContain("Inbox and approvals unavailable");
    expect(data.text).not.toMatch(/LL-private|community:|private|Cost|Restock plan/);
    expect(db.restock).not.toHaveBeenCalled();
  });
  it("returns errors when selections are invalid or all sources fail", async () => {
    db.sales.mockRejectedValue(Error());
    expect((await exportBrief("sales")).status).toBe(503);
    expect((await exportBrief("sales,sales")).status).toBe(400);
    expect((await exportBrief("sales&reports=restock")).status).toBe(400);
  });
  it("marks disconnected sample exports and keeps live keys out of the flow", async () => {
    db.configured.mockReturnValue(false);
    db.restock.mockResolvedValue({ ...restock, demo: true });
    const { data } = await (await exportBrief("restock")).json();
    expect(data.demo).toBe(true);
    expect(data.text).toContain("Sample studio data");
    expect(data.text).toContain("4 suggested");
    expect(db.authorization).not.toHaveBeenCalled();
    expect(db.actor).not.toHaveBeenCalled();
  });
});
