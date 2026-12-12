import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { readPurchasing } from "@/lib/lace/purchasing-data";
import { POST } from "./route";

vi.mock("@/lib/admin-auth", () => ({
  getAdminActor: async () => actor,
  getAdminActorFromCookies: async () => actor,
}));
vi.mock("@/lib/db", () => ({
  isLaceDbConfigured: () => configured,
  getLaceDb: () => configured ? { rpc, from } : null,
}));
vi.mock("@/lib/lace/catalog-data", () => ({ readCatalog: () => catalog() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const request = (body: unknown) => new NextRequest("http://localhost/api/admin/purchasing", {
  method: "POST", body: JSON.stringify(body),
});
const owner = { role: "owner", id: "11111111-1111-4111-8111-111111111111" };
const supplier = { id: "22222222-2222-4222-8222-222222222222", name: "Example supplier" };
const line = { variant_id: "33333333-3333-4333-8333-333333333333", quantity: 2, unit_cost_cents: 1999 };
const draft = { type: "draft", supplier_id: supplier.id, items: [line], notes: "", expected_on: "2028-02-29" };
const receive = { type: "transition", order_id: "44444444-4444-4444-8444-444444444444", from: "ordered", to: "received" };
const ledgerOrder = {
  id: receive.order_id, supplier_id: supplier.id, total_cents: 3998, purchase_order_items: [line],
};

let actor: { id: string; role: string } | null;
let configured: boolean;
const rpc = vi.fn();
const catalog = vi.fn();
const range = vi.fn();
const from = vi.fn((table: string) => {
  const query = {
    select() { return query; },
    order() { return query; },
    range(start: number) { return range(table, start); },
  };
  return query;
});

beforeEach(() => {
  vi.clearAllMocks();
  actor = owner;
  configured = true;
  catalog.mockResolvedValue({ products: [], demo: false });
  range.mockImplementation((table: string) => ({
    data: table === "suppliers" ? [supplier] : [ledgerOrder], count: 1, error: null,
  }));
  rpc.mockResolvedValue({ data: receive.order_id, error: null });
});

describe("private purchasing ledger", () => {
  it.each([
    [null, 401], [{ id: "other", role: "viewer" }, 403], [{ id: "other", role: "staff" }, 403],
    [{ id: "demo", role: "owner" }, 403],
  ] as const)("denies reads and writes for %j", async (user, status) => {
    actor = user;
    expect(await readPurchasing()).toBeNull();
    expect((await POST(request(receive))).status).toBe(status);
    expect(from).not.toHaveBeenCalled();
    expect(catalog).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("serves a demo catalog without reading private tables or simulating a server mutation", async () => {
    configured = false;
    catalog.mockResolvedValueOnce({ demo: true, products: [] });
    expect(await readPurchasing()).toMatchObject({ demo: true });
    expect((await POST(request(draft))).status).toBe(503);
    expect(from).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("reads all pages even if the provider returns fewer rows than requested", async () => {
    range.mockImplementation((table: string, start: number) => table === "suppliers"
      ? { data: [supplier], count: 1 }
      : { data: [{ ...ledgerOrder, id: String(start) }], count: 2 });
    const ledger = await readPurchasing();
    expect(ledger?.demo).toBe(false);
    expect(ledger?.data.orders.map(({ id }) => id)).toEqual(["0", "1"]);
  });

  it("refuses a partial ledger, a live error or a substituted demo catalog", async () => {
    range.mockImplementationOnce(() => ({ data: null, error: {}, count: null }));
    await expect(readPurchasing()).rejects.toThrow("full purchasing ledger");
    range.mockImplementation((table: string) => ({
      data: table === "suppliers" ? [supplier] : [{ ...ledgerOrder, purchase_order_items: [] }], count: 1,
    }));
    await expect(readPurchasing()).rejects.toThrow("Incomplete purchase order");
    catalog.mockResolvedValueOnce({ demo: true, products: [] });
    await expect(readPurchasing()).rejects.toThrow("catalog");
  });
});

describe("owner purchasing route", () => {
  it("accepts a trimmed contact without sending anything", async () => {
    const body = { type: "supplier", name: " Example ", contact_name: " Luz ", email: "sample@example.test" };
    expect((await POST(request(body))).status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("record_purchasing", {
      p_actor_id: owner.id,
      p_action: { ...body, name: "Example", contact_name: "Luz", phone: "", notes: "" },
    });
  });

  it.each([
    { type: "supplier", name: "   " }, { type: "supplier", name: "Shop", email: "a@" },
    { ...draft, expected_on: "2026-02-29" }, { ...draft, supplier_id: "wrong" },
    { ...draft, items: [] }, { ...draft, items: [line, line] },
    { ...draft, items: [{ ...line, quantity: 1.5 }] },
    { ...draft, items: [{ ...line, variant_id: "grace-veil-1" }] },
    { ...draft, items: [{ ...line, unit_cost_cents: 1.25 }] },
    { ...draft, items: [{ ...line, unit_cost_cents: -20 }] },
    { ...draft, items: [{ ...line, unit_cost_cents: 50000000 }] },
    { ...receive, from: "draft" }, { ...receive, from: "received" }, { ...receive, to: "draft" },
  ])("rejects invalid draft or transition %# before reaching the database", async (bad) => {
    expect((await POST(request(bad))).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("passes only whitelisted draft data and the authenticated owner's ID", async () => {
    const input = { ...draft, actor_id: "other", total_cents: 0, status: "received", items: [{ ...line, sku: "spoofed", stock: 70 }] };
    expect((await POST(request(input))).status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("record_purchasing", { p_actor_id: owner.id, p_action: draft });
    expect(revalidatePath).not.toHaveBeenCalledWith("/shop");
  });

  it("uses one receipt RPC and refreshes stock, costs and the storefront", async () => {
    const response = await POST(request({ ...receive, items: [{ ...line, quantity: 90 }] }));
    expect(await response.json()).toEqual({ ok: true, data: { id: receive.order_id } });
    expect(rpc).toHaveBeenCalledExactlyOnceWith("record_purchasing", { p_actor_id: owner.id, p_action: receive });
    expect(from).not.toHaveBeenCalled();
    for (const path of ["/admin/purchasing", "/admin/inventory", "/admin/margins", "/shop"]) {
      expect(revalidatePath).toHaveBeenCalledWith(path);
    }
  });

  it.each([["42501", 403], ["P0001", 409], ["22003", 409], ["23503", 409], ["UNKNOWN", 503]] as const)(
    "does not confirm or leak database errors for %s", async (code, status) => {
      rpc.mockResolvedValueOnce({ data: null, error: { code, message: "sensitive details" } });
      const response = await POST(request(receive));
      expect(response.status).toBe(status);
      expect(await response.text()).not.toContain("sensitive details");
      expect(revalidatePath).not.toHaveBeenCalled();
    },
  );
});
