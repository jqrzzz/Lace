import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getOperationsBrief } from "./operations-brief";

const secret = "Do not send this detail";
const products = [0, 4, 1, 3, 8, 2, 0, 1].map((stock, i) => ({
  sku: "SKU-" + i, stock, low_stock_alert: i === 1 ? 4 : 3, unit_cost_cents: 4300,
}));
const orders = Array.from({ length: 6 }, (_, i) => ({
  order_number: "LL-" + i, status: i ? "processing" : "paid",
  gift_note: secret, customer_email: secret, internal_notes: secret,
  shipping_address: { name: secret, line1: secret, city: secret, country: "US", state: "CA", zip: "00000" },
  order_items: [{ name: secret, sku: "SKU-" + i, quantity: 1 }],
  inventory_issues: i === 0 ? [{ description: secret }] : null,
}));
const gifts = [
  { status: "pending", quantity: 4, recipient_id: null },
  { status: "allocated", quantity: 5, recipient_id: secret },
  { status: "shipped", quantity: 2, recipient_id: secret },
  { status: "delivered", quantity: 12, recipient_id: secret },
];

const requests: URL[] = [];
let fail: string | undefined;
let incomplete: boolean;

beforeEach(() => {
  requests.length = 0;
  fail = undefined;
  incomplete = false;
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://store.invalid");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test");
  vi.stubGlobal("fetch", vi.fn(async (input: string, init: RequestInit) => {
    const url = new URL(input);
    requests.push(url);
    const table = url.pathname.split("/").at(-1);
    if (table === fail || init.method !== "GET") return Response.json({ error: secret }, { status: 403 });
    const offset = Number(url.searchParams.get("offset"));
    // Enforce a smaller row limit than requested on stock and mission reads.
    const rows = table === "product_variants" ? products : table === "orders" ? orders : gifts;
    const page = rows.slice(offset, offset + (table === "orders" ? 6 : 2));
    const total = incomplete && table === "product_variants" && offset ? rows.length - 1 : rows.length;
    return Response.json(page, { headers: { "Content-Range": offset + "-" + (offset + page.length - 1) + "/" + total } });
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("staff operations brief", () => {
  it("uses complete active SKU and gift counts, the oldest orders, and only projected fields", async () => {
    const brief = await getOperationsBrief();
    expect(brief.demo).toBe(false);
    expect(brief.stock).toMatchObject({ outOfStock: 2, low: 5 });
    expect(brief.stock?.alerts.map(a => a.sku)).toEqual(["SKU-0", "SKU-6", "SKU-2", "SKU-7", "SKU-5"]);
    expect(brief.shipping?.count).toBe(6);
    expect(brief.shipping?.oldest).toHaveLength(5);
    expect(brief.shipping?.oldest[0]).toEqual({ number: "LL-0", status: "paid", issues: ["Inventory hold"] });
    expect(brief.shipping?.oldest[1]).toEqual({ number: "LL-1", status: "processing", issues: [] });
    expect(brief.giving).toEqual({ pendingGifts: 1, pendingVeils: 4, assignedGifts: 2, assignedVeils: 7 });
    expect(JSON.stringify(brief)).not.toMatch(/Do not send|cost|4300|recipient|gift_note|customer|address|items/i);
    const stock = requests.find(url => url.pathname.endsWith("product_variants"))!.searchParams;
    expect(stock.get("products.active")).toBe("eq.true");
    expect(stock.get("select")).toContain("products!inner");
    const shipping = requests.find(url => url.pathname.endsWith("orders"))!.searchParams;
    expect(shipping.get("status")).toBe("in.(paid,processing)");
    expect(shipping.get("order")).toContain("created_at.asc");
  });

  it("marks failed and incomplete live queues unavailable, never substituting sample data or zeros", async () => {
    fail = "orders";
    incomplete = true;
    const brief = await getOperationsBrief({ allowDemo: true });
    expect(brief).toMatchObject({ demo: false, stock: null, shipping: null, giving: { pendingVeils: 4 } });
    expect(JSON.stringify(brief)).not.toContain(secret);
    fail = "mission_gifts";
    expect((await getOperationsBrief()).giving).toBeNull();
  });

  it("distinguishes empty queues from read failures", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json([], { headers: { "Content-Range": "*/0" } })));
    expect(await getOperationsBrief()).toMatchObject({
      demo: false, stock: { outOfStock: 0, low: 0, alerts: [] },
      shipping: { count: 0, oldest: [] }, giving: { pendingGifts: 0, assignedVeils: 0 },
    });
  });

  it("uses fixtures only when explicitly requested by the disconnected console", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    await expect(getOperationsBrief()).rejects.toThrow("unavailable");
    const brief = await getOperationsBrief({ allowDemo: true });
    expect(brief.demo).toBe(true);
    expect(brief.shipping?.oldest[0].number).toBe("LL-2026-1040");
    expect(brief.stock?.alerts[0].sku).toMatch(/^SAMPLE-/);
    expect(brief.giving?.pendingGifts).toBe(0);
    expect(requests).toEqual([]);
  });
});
