import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getRestockPlan } from "@/lib/lace/replenishment-data";
import ReplenishmentPage from "./page";

const { actor, rpc, live } = vi.hoisted(() => ({ actor: vi.fn(), rpc: vi.fn(), live: vi.fn() }));
vi.mock("@/lib/admin-auth", () => ({ getAdminActorFromCookies: actor }));
vi.mock("@/lib/db", () => ({ getLaceDb: () => live() ? { rpc } : null, isLaceDbConfigured: live }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({}),
  redirect: (path: string) => { throw new Error(path); },
}));

const asOf = "2026-03-30T12:30:00.000Z";
const row = {
  sku: "LL-1", name: "Sun Veil", color: "White", threshold: 3, sold: 12,
  stock: 2, held: 1, inbound: 3, vendor: "Private vendor", notes: "Order ref",
};
const render = async () => renderToStaticMarkup(await ReplenishmentPage());

beforeEach(() => {
  live.mockReturnValue(true);
  actor.mockResolvedValue({ role: "owner", id: "owner1" });
  rpc.mockResolvedValue({ data: { asOf, unmatchedHolds: 4, items: [row] } });
});
afterEach(() => vi.resetAllMocks());

describe("Stock planning data", () => {
  it.each([null, { role: "viewer" }, { role: "owner", id: "demo" }])("gates a live read for %j", async invalid => {
    actor.mockResolvedValue(invalid);
    await expect(render()).rejects.toThrow("/admin");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("gives staff an aggregate view with no supplier link or contact fields", async () => {
    actor.mockResolvedValue({ role: "staff", id: "employee" });
    const html = await render();
    expect(html).toContain("Order 5 units");
    expect(html).toContain("Review holds");
    expect(html).not.toMatch(/Private vendor|Order ref|\/admin\/purchasing|Start purchase/);
  });

  it("shows a purchase link only to the owner and limits tool data to SKU counts", async () => {
    const html = await render();
    expect(html).toContain('href="/admin/purchasing?sku=LL-1"');
    expect(html).toContain("Sun Veil");
    const plan = await getRestockPlan();
    expect(plan).toMatchObject({ demo: false, asOf, suggestedUnits: 5, unmatchedHolds: 4 });
    expect(rpc).toHaveBeenCalledWith("replenishment_snapshot");
    expect(JSON.stringify(plan)).not.toMatch(/Sun Veil|White|Private vendor|Order ref/);
  });

  it("fails closed on bad live data, even when samples are allowed", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "secret error" } });
    await expect(getRestockPlan({ allowDemo: true })).rejects.toThrow("verify");
    const html = await render();
    expect(html).toContain("Restock planner unavailable");
    expect(html).not.toMatch(/Sample demand|secret error/);
    rpc.mockResolvedValue({ data: { asOf, unmatchedHolds: 4, items: [{ ...row, held: null }] } });
    expect(await render()).toContain("Restock planner unavailable");
    await expect(getRestockPlan()).rejects.toThrow();
  });

  it("only uses sample figures after explicit opt-in when the store is offline", async () => {
    live.mockReturnValue(false);
    await expect(getRestockPlan()).rejects.toThrow("unavailable");
    const plan = await getRestockPlan({ allowDemo: true });
    expect(plan.demo).toBe(true);
    expect(plan.activeSkus).toBeGreaterThan(0);
    expect(await render()).toContain("Sample demand");
    expect(actor).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });
});
