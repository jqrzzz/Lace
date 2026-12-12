import { createClient } from "@supabase/supabase-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getLaceDb } from "@/lib/db";
import { MOCK_ORDERS } from "./mock";
import { getOrderFull } from "./queries";
import { loadOrderQueue, orderHref, orderQueue, PAGE_SIZE } from "./order-queue";
import { formatAddress, missingPackingInfo, trackingUrl } from "./order-fulfillment";
import { samplePackingDetails } from "./order-sample";

vi.mock("@/lib/db", () => ({ getLaceDb: vi.fn(() => null) }));
afterEach(() => vi.resetAllMocks());

// Exercise the actual PostgREST query builder, with only the transport mocked.
function mockOrderResponse(response: Response) {
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(response);
  const db = createClient("https://orders.example.test", "test", {
    db: { schema: "lace" },
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch },
  });
  vi.mocked(getLaceDb).mockReturnValueOnce(db);
  return () => new URL(String(fetch.mock.calls[0][0])).searchParams;
}

describe("order queue", () => {
  it("bounds invalid filters and encodes search state in detail and back links", () => {
    expect(orderQueue({ status: "constructor", q: ["maria"], page: "2.5" }))
      .toEqual({ status: "all", page: 1, q: "" });
    const state = orderQueue({ q: "  A&B  ", status: "paid", page: "3" });
    expect(orderHref(state)).toBe("/admin/orders?status=paid&q=A%26B&page=3");
    expect(orderHref(state, "LL/123")).toBe("/admin/orders/LL%2F123?status=paid&q=A%26B&page=3");
  });

  it("filters demo orders by status, number, customer, email and tracking", async () => {
    const queue = await loadOrderQueue(orderQueue({ status: "to-ship" }));
    expect(queue?.orders.map(o => o.status)).toEqual(["processing", "paid", "paid"]);
    for (const q of ["1042", "LÓPEZ", "Maria.Lopez@", "94055"]) {
      expect((await loadOrderQueue(orderQueue({ q })))?.count).toBe(1);
    }
    expect((await loadOrderQueue(orderQueue({ status: "failed" })))?.count).toBe(0);
  });

  it("applies search and status before pagination, escapes special names, and sums units", async () => {
    const query = mockOrderResponse(Response.json(
      [{ ...MOCK_ORDERS[0], order_items: [{ quantity: 2 }, { quantity: 3 }] }],
      { headers: { "content-range": "20-20/21" } },
    ));
    const result = await loadOrderQueue(orderQueue({
      q: 'Díaz, "Ana"_%', status: "to-ship", page: "2",
    }));
    expect(query().get("status")).toBe("in.(paid,processing)");
    expect(query().get("or")).toContain(String.raw`customer_name.ilike."%Díaz, \"Ana\"\\_\\%%"`);
    expect(query().get("offset")).toBe(String(PAGE_SIZE));
    expect(query().get("limit")).toBe(String(PAGE_SIZE));
    expect(query().get("order")).toBe("created_at.asc,id.asc");
    expect(result?.orders[0].item_count).toBe(5);
    expect(result?.count).toBe(21);
  });

  it("keeps a live failure distinct from a successful empty queue", async () => {
    mockOrderResponse(Response.json({ message: "Offline" }, { status: 400 }));
    expect(await loadOrderQueue(orderQueue({}))).toBeNull();
  });
});

describe("packing", () => {
  it("uses the recipient, flags a missing name, and keeps sample data distinct", async () => {
    const original = await getOrderFull("LL-2026-1042");
    const sample = samplePackingDetails(original!);
    expect(formatAddress(sample.shipping_address)).toBe("Sample Recipient\n100 Sample Lane\nExample City, CA 00000\nUS");
    expect(missingPackingInfo(sample)).toEqual([]);
    expect(missingPackingInfo(original!)).toEqual(["recipient name", "shipping address", "order items"]);
  });

  it("recognizes gift orders with no note from the Stripe snapshot", async () => {
    const request = mockOrderResponse(Response.json([{ ...MOCK_ORDERS[0], gift_flag: "true", gift_note: null }]));
    expect((await getOrderFull("LL-2026-1042"))?.is_gift).toBe(true);
    expect(request().get("select")).toContain("gift_flag:metadata->stripe_session_metadata->>is_gift");
  });

  it("only links recognized carriers and escapes the tracking number", () => {
    expect(trackingUrl("UPS", "1Z&2")).toBe("https://www.ups.com/track?tracknum=1Z%262");
    expect(trackingUrl("Other", "1Z")).toBeNull();
    expect(trackingUrl("USPS", null)).toBeNull();
  });
});
