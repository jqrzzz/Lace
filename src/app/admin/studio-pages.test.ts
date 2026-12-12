import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Inventory from "./inventory/page";
import Sourcing from "./sourcing/page";
import Margins from "./margins/page";

const { actor, catalog, from } = vi.hoisted(() => ({
  actor: vi.fn(), catalog: vi.fn(), from: vi.fn(),
}));
vi.mock("@/lib/admin-auth", () => ({ getAdminActorFromCookies: actor }));
vi.mock("@/lib/db", () => ({ isLaceDbConfigured: () => true, getLaceDb: () => ({ from }) }));
vi.mock("@/lib/lace/catalog-data", () => ({ readCatalog: catalog }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({}),
  redirect: (path: string) => { throw new Error(path); },
}));

const margins = () => Margins({ searchParams: Promise.resolve({ sku: "PEARL" }) });
const product = {
  name: "Grace", active: true, slug: "grace", price_cents: 4900,
  product_variants: [{ id: "1", sku: "PEARL", variant_name: "Pearl", stock: 2, low_stock_alert: 3, price_cents: 5100 }],
};
const card = {
  variant_id: "1", revision: 2, supply_cents: 1350, labor_cents: 550, packaging_cents: 175, postage_cents: 520,
  gift_cents: 950, fixed_fee_cents: 30, fee_bps: 290, target_bps: 3000,
};
const receipt = { variant_id: "1", unit_cost_cents: 1200, po_number: "PO-52", received_at: "2026-05-05" };

beforeEach(() => {
  actor.mockResolvedValue({ id: "owner", role: "owner" });
  catalog.mockResolvedValue({ products: [product], demo: false });
});
afterEach(() => vi.resetAllMocks());

describe("Server-side access to inventory and cost estimates", () => {
  it.each([null, { role: "viewer" }, { role: "owner", id: "demo" }])("checks access before catalog reads for %j", async invalid => {
    actor.mockResolvedValue(invalid);
    await expect(margins()).rejects.toThrow("/admin");
    await expect(Sourcing()).rejects.toThrow("/admin");
    await expect(Inventory()).rejects.toThrow("/admin");
    expect(catalog).not.toHaveBeenCalled();
    expect(from).not.toHaveBeenCalled();
  });

  it("allows staff to see a shortage without reading supplier or cost records", async () => {
    actor.mockResolvedValue({ id: "employee", role: "staff" });
    await expect(margins()).rejects.toThrow("/admin");
    await expect(Sourcing()).rejects.toThrow("/admin");
    const issue = { order_item_id: "item", reason: "short_stock", sku: "PEARL", name: "Grace", shortfall: 3 };
    from.mockImplementation((name: string) => ({
      select() { return this; }, order() { return this; }, in() { return this; }, not() { return this; },
      limit() {
        return name === "orders" ? { count: 1, data: [{ id: "order", order_number: "LL-1", inventory_issues: [issue] }] }
          : { data: [] };
      },
    }));
    const html = renderToStaticMarkup(await Inventory());
    expect(html).toContain("Short by 1");
    expect(html).toContain("An owner must confirm");
    expect(html).not.toMatch(/Plan price|Review allocation|Restock/);
    expect(from.mock.calls.map(c => c[0])).toEqual(["orders", "stock_movements"]);
  });

  it("allows an owner to project a run without loading supplier prices or customer data", async () => {
    const html = renderToStaticMarkup(await Sourcing());
    expect(html).toContain("Make cost per veil");
    expect(html).toContain("Quote request");
    expect(html).toContain("Traveler");
    expect(catalog).not.toHaveBeenCalled();
    expect(from).not.toHaveBeenCalled();
  });

  it("shows an owner the stored estimate and a separate receipt without changing costs", async () => {
    from.mockImplementation((name: string) => ({
      select: () => ({ count: 1, data: name === "variant_costs" ? [card] : [receipt] }),
    }));
    const html = renderToStaticMarkup(await margins());
    expect(html).toContain("Saved estimate");
    expect(html).toContain("$17.65");
    expect(html).toContain("Use $12.00 for materials");
    expect(html).toContain("Checkout is paused for this color");
    expect(html).not.toContain("Example costs");
  });

  it("never fills missing live cost records with sample figures", async () => {
    from.mockReturnValue({ select: () => ({ count: 0, data: [] }) });
    expect(renderToStaticMarkup(await margins())).toContain("Complete the cost fields");
    from.mockReturnValue({ select: () => ({ count: 2, data: [card] }) });
    expect(renderToStaticMarkup(await margins())).toContain("Couldn’t load costs and receipts");
  });
});
