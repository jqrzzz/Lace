import { describe, expect, it } from "vitest";
import { latestCosts, type StockRow } from "./studio-stock";
import { allocationPlan, type HoldLine } from "./stock-holds";
import { hundredths, projectSale, readCosts } from "./unit-costs";
import { toOrderSummary, type OrderRow } from "./queries";

const costs = {
  supply_cents: 1350, labor_cents: 550, packaging_cents: 175, postage_cents: 520,
  gift_cents: 950, fixed_fee_cents: 30, fee_bps: 290, target_bps: 3000,
};
describe("One sale funds one gift", () => {
  it("counts one delivered gift, one payment and US shipping", () => {
    expect(projectSale(4900, costs)).toMatchObject({
      shipping: 599, fee: 189, received: 5499, contribution: 1765, onTarget: true, recommended: 5400,
    });
    expect(projectSale(7499, costs).shipping).toBe(599);
    expect(projectSale(7500, costs).shipping).toBe(0);
    expect(projectSale(1200, costs).contribution).toBeLessThan(0);
  });
  it("rounds the processor fee before comparing the target, even near a 100% total rate", () => {
    for (const fee_bps of [0, 1, 249, 290, 899, 1900, 4000]) {
      for (const target_bps of [0, 1000, 3000, 5900, 9999 - fee_bps]) {
        for (const supply_cents of [0, 1, 340, 1999, 15000, 35050]) {
          const card = { ...costs, fee_bps, target_bps, supply_cents };
          const { recommended } = projectSale(4900, card);
          if (recommended === null) continue;
          const fee = 30 + Math.round(recommended * fee_bps / 10000);
          const remaining = recommended - (2195 + supply_cents) - fee;
          expect(remaining * 10000).toBeGreaterThanOrEqual(recommended * target_bps);
        }
      }
    }
    expect(projectSale(4900, { ...costs, target_bps: 9709, supply_cents: 99999999 }).recommended).toBeNull();
  });
  it("uses exact cents and rejects out-of-range or imprecise estimates", () => {
    expect(hundredths("2.90")).toBe(290);
    expect(hundredths(".7")).toBe(70);
    expect(hundredths("0")).toBe(0);
    for (const value of ["", "   ", ".", "1.234", "1e3", "1,50", "-1", "1000000"]) expect(hundredths(value)).toBeNull();
    expect(readCosts({ ...costs, fee_bps: 7000 })).toBeNull();
    expect(readCosts({ ...costs, postage_cents: 0.1 })).toBeNull();
    expect(readCosts({ ...costs, gift_cents: -1 })).toBeNull();
    expect(readCosts({ ...costs, retail: 1 })).toEqual(costs);
  });
  it("only suggests the most recently received quote for each color", () => {
    const line = (po_number: string, received_at: string | null, unit_cost_cents: number) => ({
      po_number, received_at, purchase_order_items: [{ variant_id: "ivory", unit_cost_cents }],
    });
    expect(latestCosts([line("A", "2026-03-09", 950), line("B", null, 1600), line("C", "2026-03-01", 880)]))
      .toEqual({ ivory: { cents: 950, date: "2026-03-09", po: "A" } });
  });
});

describe("Paid order holds", () => {
  const row: StockRow = { id: "1", name: "Veil", sku: "LL-01", color: "Pearl", stock: 2, price: 4900,
    preorder: false, priceConflict: false, low_stock_alert: 1, active: true, slug: "veil" };
  const first: HoldLine = { order_item_id: "a", name: "Veil", sku: "ll-01", variant_name: "Pearl", shortfall: 2, reason: "short_stock" };
  const second: HoldLine = { ...first, order_item_id: "b", sku: null, shortfall: 1, reason: "missing_sku" };
  it("requires a manual match on missing SKU and counts repeated colors together", () => {
    expect(allocationPlan([first, second], [row], {})).toBeNull();
    expect(allocationPlan([first, second], [row], { a: "ignore", b: "1" })).toEqual([{ row, units: 3, shortage: 1 }]);
    expect(allocationPlan([first], [row], {})).toEqual([{ row, units: 2, shortage: 0 }]);
  });
  it("only projects a flag into summaries and accepts historical orders", () => {
    const record = { id: "1", order_number: "LL-2026-0001" } as OrderRow;
    expect(toOrderSummary(record).inventory_hold).toBe(false);
    expect(toOrderSummary({ ...record, inventory_issues: [] }).inventory_hold).toBe(false);
    const held = toOrderSummary({ ...record, inventory_issues: [first] });
    expect(held.inventory_hold).toBe(true);
    expect(held).not.toHaveProperty("inventory_issues");
  });
});
