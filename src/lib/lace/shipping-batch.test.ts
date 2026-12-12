import { createClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { loadShipping, SHIPPING_PAGE_SIZE } from "./shipping-data";
import { packingIssues, pickList, readyToShip, shipmentFields, type Shipment } from "./shipping-batch";

vi.mock("@/lib/db", () => ({ getLaceDb: () => null }));

const address = { name: "Recipient", line1: "100 Test Lane", line2: null, city: "Test", state: "CA", zip: "00000", country: "US" };
const item = { sku: "LACE-IV", name: "Grace Veil", variant_name: "Ivory", quantity: 1 };
const order: Shipment = {
  id: "1", number: "LL-1", status: "paid", placed: "2026-01-02", shipped: null,
  address, items: [item], tracking: null, carrier: null, held: false, gift: false, note: null,
};

describe("Shipping batches", () => {
  it("counts units by SKU and breaks repeated lines down by order", () => {
    const next = {
      ...order, number: "LL-2", status: "processing" as const,
      items: [item, { ...item, quantity: 3 }, { ...item, sku: "LACE-PW", variant_name: "Pearl White" }],
    };
    const lines = pickList([order, next, { ...order, held: true }]);
    expect(lines.map(line => [line.sku, line.count])).toEqual([["LACE-IV", 5], ["LACE-PW", 1]]);
    expect([...lines[0].destinations]).toEqual([["LL-1", 1], ["LL-2", 4]]);
  });

  it("keeps held, incomplete and non-ready orders out of the pick list", () => {
    expect(packingIssues({ ...order, held: true, address: null, items: [] })).toEqual([
      "Inventory hold", "Missing recipient", "Incomplete address", "Missing items",
    ]);
    for (const change of [
      { address: { ...address, name: "" } }, { address: { ...address, state: null } },
      { items: [{ ...item, sku: null }] }, { items: [{ ...item, quantity: 0 }] },
      { number: "" }, { held: true },
    ]) expect(readyToShip({ ...order, ...change })).toBe(false);
    for (const status of ["shipped", "refunded", "cancelled", "pending", "failed", "delivered"] as const) {
      expect(pickList([{ ...order, status }])).toEqual([]);
    }
  });

  it("uses the existing demo recipients without including customer or pricing fields", async () => {
    const batch = await loadShipping(null, false, 1);
    expect(batch?.orders.map(o => o.status)).toEqual(["processing", "paid", "paid"]);
    const gift = batch!.orders.find(o => o.gift)!;
    expect(gift.address?.name).toBe("Sample Recipient");
    expect(gift).not.toHaveProperty("customer");
    expect(gift.items[0]).not.toHaveProperty("unit_price_cents");
    expect((await loadShipping(null, true, 1))?.orders.map(o => o.status)).toEqual(["shipped"]);
  });

  it("pages paid orders oldest first with a limited set of columns and reads active holds", async () => {
    const row = {
      id: "a", order_number: "LL-1", status: "paid", shipping_address: address, gift_flag: "true",
      order_items: [item], created_at: "2026-01-02", inventory_issues: [{ sku: "LACE-IV", shortfall: 1 }],
    };
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValueOnce(Response.json(
      [row, { ...row, id: "b", inventory_issues: [] }],
      { headers: { "content-range": "25-26/27" } },
    )).mockResolvedValueOnce(Response.json({ message: "Offline" }, { status: 400 }));
    const db = createClient("https://shipping.invalid", "test", {
      db: { schema: "lace" }, auth: { persistSession: false, autoRefreshToken: false }, global: { fetch },
    });
    const batch = await loadShipping(db, false, 2);
    const query = new URL(String(fetch.mock.calls[0][0])).searchParams;
    expect(query.get("status")).toBe("in.(paid,processing)");
    expect(query.get("order")).toBe("created_at.asc.nullslast,id.asc");
    expect(query.get("offset")).toBe(String(SHIPPING_PAGE_SIZE));
    expect(query.get("select")).toContain("inventory_issues:metadata->inventory_issues");
    expect(query.get("select")).not.toMatch(/customer_email|price|stripe_session_id|internal_notes/);
    expect(batch?.count).toBe(27);
    expect(batch?.orders.map(readyToShip)).toEqual([false, true]);
    expect(batch?.orders[0].gift).toBe(true);
    expect(await loadShipping(db, true, 1)).toBeNull();
    expect(new URL(String(fetch.mock.calls[1][0])).searchParams.get("status")).toBe("in.(shipped)");
  });

  it("validates both shipping endpoints' fields without requiring a tracking number to ship", () => {
    expect(shipmentFields({})).toEqual({ tracking_number: undefined, carrier: undefined });
    expect(shipmentFields({ carrier: " UPS ", tracking_number: " A42 " }))
      .toEqual({ carrier: "ups", tracking_number: "A42" });
    for (const bad of [
      null, [], { carrier: "constructor" }, { tracking_number: 23 },
      { tracking_number: "header\nbody" }, { tracking_number: "0".repeat(121) },
    ]) expect(shipmentFields(bad)).toBeNull();
  });
});
