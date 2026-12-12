import { describe, expect, it } from "vitest";
import { planStock, restockReport, type RestockRow, type RestockSnapshot } from "./replenishment";
import { sampleDeliveries } from "./replenishment-demo";
import { readPurchasingDemo, simulatePurchase } from "./purchasing-demo";

const pearl: RestockRow = {
  sku: "LL-PEARL", name: "Label", color: "Pearl", stock: 2, threshold: 3,
  sold: 10, held: 3, inbound: 2,
};
function data(...items: RestockRow[]): RestockSnapshot {
  return { asOf: "2026-05-01T00:00:00.000Z", demo: false, unmatchedHolds: 2, items };
}

describe("Restock planner", () => {
  it("rounds forecast demand up, adds only held units and subtracts inbound units once", () => {
    const base = data(pearl);
    expect(planStock(base)).toMatchObject({
      windowDays: 28, leadDays: 14, safetyDays: 7, skusToOrder: 1, suggestedUnits: 7,
      unmatchedHolds: 2, items: [{ demand: 8, target: 8, suggested: 7 }],
    });
    expect(planStock(base, 28, 0).suggestedUnits).toBe(9);
    expect(pearl.stock).toBe(2);
  });

  it("uses the floor for a new color with no sales and never suggests a negative quantity", () => {
    expect(planStock(data({ ...pearl, held: 0, stock: 0, sold: 0 }))).toMatchObject({
      suggestedUnits: 2, items: [{ demand: 0, target: 4 }],
    });
    expect(planStock(data({ ...pearl, stock: 25 }))).toMatchObject({ suggestedUnits: 0, skusToOrder: 0 });
  });

  it("checks ranges, duplicated SKUs and unsafe unit totals", () => {
    expect(() => planStock(data(pearl), 0, 5)).toThrow();
    expect(() => planStock(data(pearl), 2, 45)).toThrow();
    expect(() => planStock(data(pearl, { ...pearl, sku: "ll-pearl" }))).toThrow();
    expect(() => planStock(data({ ...pearl, sku: "data\nLL-1" }))).toThrow();
    for (const sold of [0.5, -1, Infinity, Number.MAX_SAFE_INTEGER]) {
      expect(() => planStock(data({ ...pearl, sold }))).toThrow();
    }
  });

  it("only shares SKUs and quantities, ranks by shortfall and totals all colors", () => {
    const source = data(...Array.from({ length: 13 }, (_, i) => ({
      ...pearl, sku: "LL-" + i, sold: i * 28, secret: "private", color: "sensitive",
    })));
    const report = restockReport(source);
    expect(report).toMatchObject({ truncated: true, activeSkus: 13, skusToOrder: 13 });
    expect(report.items).toHaveLength(10);
    expect(report.items[0]).toEqual({
      sku: "LL-12", sold: 336, stock: 2, held: 3, threshold: 3, inbound: 2, target: 252, suggested: 251,
    });
    expect(JSON.stringify(report)).not.toMatch(/sensitive|private|Label/);
    expect(report.suggestedUnits).toBe(3 + 21 * 78 - 12);
  });

  it("follows received orders and demo resets without changing the live source", () => {
    const sample = { ...data({ ...pearl, inbound: 0 }), demo: true };
    const variants = [{ id: "test", ...pearl, low_stock_alert: 3 }];
    const ledger = readPurchasingDemo(variants, null);
    const received = simulatePurchase(variants, ledger, {
      type: "transition", from: "ordered", to: "received", order_id: ledger.orders[0].id,
    });
    const saved = JSON.stringify(received);
    expect(sampleDeliveries(sample, null).items[0]).toMatchObject({ inbound: 8, stock: 2 });
    expect(sampleDeliveries(sample, saved).items[0]).toMatchObject({ inbound: 0, stock: 10 });
    expect(sampleDeliveries(sample, saved).items[0]).toMatchObject({ stock: 10 });
    expect(sampleDeliveries(sample, "bad").items[0]).toMatchObject({ inbound: 8, stock: 2 });
    expect(sampleDeliveries(data(pearl), saved)).toEqual(data(pearl));
  });
});
