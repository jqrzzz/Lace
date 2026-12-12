import { afterEach, describe, expect, it, vi } from "vitest";
import type { PurchaseVariant, PurchasingAction } from "./purchasing";
import {
  getDemoPurchases, getDemoSnapshot, readPurchasingDemo, savePurchasingDemo, simulatePurchase,
} from "./purchasing-demo";

const base: PurchaseVariant[] = [
  { id: "veil-0", sku: "V-IV", name: "Veil", color: "Ivory", stock: 11, low_stock_alert: 3 },
  { id: "veil-1", sku: "V-BK", name: "Veil", color: "Black", stock: 3, low_stock_alert: 3 },
  { id: "veil-2", sku: "V-RS", name: "Veil", color: "Rose", stock: 0, low_stock_alert: 2 },
];
const initial = readPurchasingDemo(base, null);
const draft: PurchasingAction = {
  type: "draft", supplier_id: initial.suppliers[0].id, expected_on: "", notes: "",
  items: [
    { variant_id: "veil-0", quantity: 2, unit_cost_cents: 1250 },
    { variant_id: "veil-1", quantity: 3, unit_cost_cents: 1099 },
  ],
};
const receive: PurchasingAction = {
  type: "transition", order_id: initial.orders[0].id, from: "ordered", to: "received",
};

afterEach(() => { vi.unstubAllGlobals(); });

describe("purchase simulation", () => {
  it("seeds only low and empty colors and keeps new PO numbers distinct with one low color", () => {
    expect(initial.orders.flatMap(o => o.purchase_order_items.map(i => i.sku))).toEqual(["V-BK", "V-RS"]);
    const subset = base.slice(0, 2);
    const single = readPurchasingDemo(subset, null);
    expect(single.orders).toHaveLength(1);
    const next = simulatePurchase(subset, single, draft);
    expect(next.orders[0].po_number).not.toBe(next.orders[1].po_number);
  });

  it("adds suppliers and snapshots SKU and cost on a draft without changing stock", () => {
    const supplier: PurchasingAction = {
      type: "supplier", name: "New Mill", email: "", phone: "", notes: "", contact_name: "",
    };
    const added = simulatePurchase(base, initial, supplier);
    expect(() => simulatePurchase(base, added, { ...supplier, name: "NEW MILL" })).toThrow(/already/);
    const next = simulatePurchase(base, added, { ...draft, supplier_id: added.suppliers[0].id });
    expect(next.orders[0]).toMatchObject({
      supplier_id: added.suppliers[0].id, status: "draft", total_cents: 5797, expected_on: null,
      purchase_order_items: [{ ...draft.items[0], sku: "V-IV" }, { ...draft.items[1], sku: "V-BK" }],
    });
    expect(next.variants).toEqual(base);
    expect(initial).toEqual(readPurchasingDemo(base, null));
    expect(() => simulatePurchase(base, initial, { ...draft, supplier_id: added.suppliers[0].id })).toThrow(/supplier/);
    expect(() => simulatePurchase([], initial, draft)).toThrow(/SKU/);
  });

  it("applies each receipt once, sums repeated SKUs and rejects stale or skipped transitions", () => {
    const first = simulatePurchase(base, initial, receive);
    expect(first.variants.map(v => v.stock)).toEqual([11, 11, 0]);
    expect(() => simulatePurchase(base, first, receive)).toThrow(/changed/);
    const pending = simulatePurchase(base, first, draft);
    const order_id = pending.orders[0].id;
    expect(() => simulatePurchase(base, pending, { ...receive, order_id, from: "draft" })).toThrow(/changed/);
    const placed = simulatePurchase(base, pending, { type: "transition", order_id, from: "draft", to: "ordered" });
    expect(placed.variants).toEqual(first.variants);
    const second = simulatePurchase(base, placed, { ...receive, order_id });
    expect(second.variants.map(v => v.stock)).toEqual([13, 14, 0]);
    expect(base.map(v => v.stock)).toEqual([11, 3, 0]);
  });

  it.each(initial.orders)("cancels a $status order without receiving any stock", (order) => {
    const cancelled = simulatePurchase(base, initial, {
      type: "transition", order_id: order.id, from: order.status, to: "cancelled",
    });
    expect(cancelled.orders.find(o => o.id === order.id)?.cancelled_at).toBeTruthy();
    expect(readPurchasingDemo(base, JSON.stringify(cancelled))).toEqual(cancelled);
    expect(cancelled.variants).toEqual(base);
    expect(() => simulatePurchase(base, cancelled, { ...receive, order_id: order.id, from: "cancelled" })).toThrow();
  });
});

describe("demo purchase storage", () => {
  it("persists the ledger alone, restores receipts against current stock and notifies on save and reset", () => {
    const storage = new Map<string, string>();
    const dispatchEvent = vi.fn();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
        removeItem: (key: string) => storage.delete(key),
      },
      dispatchEvent,
    });
    const received = simulatePurchase(base, initial, receive);
    savePurchasingDemo(received);
    expect(JSON.parse(getDemoSnapshot()!)).toEqual({ suppliers: received.suppliers, orders: received.orders });
    expect(getDemoPurchases()).toEqual(received.orders);
    expect(readPurchasingDemo(base)).toEqual(received);
    const updated = base.map(v => ({ ...v, stock: v.stock + 1 }));
    expect(readPurchasingDemo(updated).variants.map(v => v.stock)).toEqual([12, 12, 1]);
    savePurchasingDemo(null);
    expect(getDemoSnapshot()).toBeNull();
    expect(getDemoPurchases()).toEqual([]);
    expect(readPurchasingDemo(base)).toEqual(initial);
    expect(dispatchEvent.mock.calls.map(([event]) => event.type)).toEqual(["lace:purchasing-demo", "lace:purchasing-demo"]);
  });

  it("falls back on server or blocked reads and surfaces failed writes without notifying", () => {
    vi.stubGlobal("window", undefined);
    expect(getDemoSnapshot()).toBeNull();
    const dispatchEvent = vi.fn();
    vi.stubGlobal("window", { get localStorage() { throw new Error("blocked"); }, dispatchEvent });
    expect(readPurchasingDemo(base)).toEqual(initial);
    expect(() => savePurchasingDemo(initial)).toThrow("blocked");
    expect(dispatchEvent).not.toHaveBeenCalled();
  });

  const { suppliers, orders: [receipt] } = simulatePurchase(base, initial, receive);
  const line = receipt.purchase_order_items[0];
  it.each([
    ["invalid JSON", "{"],
    ["missing arrays", "{}"],
    ["duplicate supplier IDs", JSON.stringify({ suppliers: [...suppliers, suppliers[0]], orders: [receipt] })],
    ["missing supplier", JSON.stringify({ suppliers: [], orders: [receipt] })],
    ["duplicate order IDs", JSON.stringify({ suppliers, orders: [receipt, receipt] })],
    ["incorrect total", JSON.stringify({ suppliers, orders: [{ ...receipt, total_cents: 1 }] })],
    ["missing order date", JSON.stringify({ suppliers, orders: [{ ...receipt, ordered_at: null }] })],
    ["cancelled receipt", JSON.stringify({ suppliers, orders: [{ ...receipt, cancelled_at: receipt.received_at }] })],
    ["invalid quantity", JSON.stringify({ suppliers, orders: [{
      ...receipt, total_cents: 0, purchase_order_items: [{ ...line, quantity: 0 }],
    }] })],
  ])("ignores a stored receipt with %s for both costs and stock", (_, raw) => {
    vi.stubGlobal("window", { localStorage: { getItem: () => raw } });
    expect(getDemoPurchases()).toEqual([]);
    expect(readPurchasingDemo(base)).toEqual(initial);
  });
});
