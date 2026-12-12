import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { writeAudit } from "@/lib/agent/store";
import { readCatalog } from "@/lib/lace/catalog-data";
import { parseCents } from "@/lib/lace/catalog-values";
import { POST as create } from "./route";
import { PATCH as update } from "./[slug]/route";
import { POST as archive } from "./[slug]/archive/route";
import { POST as restore } from "./[slug]/restore/route";
import { PATCH as stock, POST as addColor } from "./[slug]/variants/route";

vi.mock("@/lib/admin-auth", () => ({
  getAdminActor: async () => actor,
  actorLabel: () => "Store owner",
}));
vi.mock("@/lib/db", () => ({ getLaceDb: () => configured ? db : null }));
vi.mock("@/lib/agent/store", () => ({ writeAudit: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

type Fields = Record<string, unknown>;
type Result = { data: Fields | null; error: { code: string } | null };
let actor: Fields | null;
let current: Result;
let result: Result;
let configured: boolean;
const writes: { table: string; fields: Fields; filters: Fields }[] = [];

// Capture all predicates on the actual UPDATE, independently of the SELECT.
const db = {
  from(table: string) {
    const filters: Fields = {};
    let writing = false;
    const query = {
      select() { return query; },
      eq(field: string, value: unknown) { filters[field] = value; return query; },
      order() { return Promise.resolve(current); },
      update(fields: Fields) {
        writing = true;
        writes.push({ table, fields, filters });
        return query;
      },
      insert(fields: Fields) { return query.update(fields); },
      single() { return query.maybeSingle(); },
      maybeSingle() { return Promise.resolve(writing ? result : current); },
    };
    return query;
  },
};

const request = (body: unknown) => new NextRequest("http://localhost/api/admin/products", {
  method: "POST", body: JSON.stringify(body),
});
const context = { params: Promise.resolve({ slug: "rose" }) };
const draft = { slug: "rose", name: "Rose", category: "signature", price_cents: 5500 };
const product = {
  ...draft, id: "product-1", updated_at: "p1", metadata: { personality: ["light"], style: "Cape" },
};
const color = {
  id: "color-1", sku: "ROSE-IVORY", variant_name: "Ivory", price_cents: null, stock: 4, sort: 1, updated_at: "v1",
};
const counts = { stock: 0, low_stock_alert: 2 };
const change = { ...counts, id: color.id, updated_at: color.updated_at };
const version = { updated_at: product.updated_at };

beforeEach(() => {
  vi.clearAllMocks();
  writes.length = 0;
  actor = { id: "owner-1", role: "owner" };
  configured = true;
  current = { data: { ...product, product_variants: [color] }, error: null };
  result = { data: { id: product.id, updated_at: "new-version" }, error: null };
});

describe("catalog access and data sources", () => {
  it.each([
    [null, 401],
    [{ role: "viewer" }, 403],
    [{ role: "staff" }, 403],
    [{ role: "owner", id: "demo" }, 403],
  ] as const)("blocks writes by %j", async (user, status) => {
    actor = user;
    expect((await stock(request(change), context)).status).toBe(status);
    expect((await create(request(draft))).status).toBe(status);
    expect(writes).toHaveLength(0);
    expect(writeAudit).not.toHaveBeenCalled();
  });

  it("marks sample reads and never simulates a saved change", async () => {
    configured = false;
    const catalog = await readCatalog();
    expect(catalog.demo).toBe(true);
    expect(catalog.products[0].product_variants[0].sku).toMatch(/^SAMPLE-/);
    expect((await create(request(draft))).status).toBe(503);
    expect(writes).toHaveLength(0);
  });

  it("surfaces a live read failure instead of substituting sample products", async () => {
    current = { data: null, error: { code: "PGRST000" } };
    await expect(readCatalog()).rejects.toThrow("live catalog");
    expect((await stock(request(change), context)).status).toBe(503);
    expect(writes).toHaveLength(0);
  });
});

describe("stock by color", () => {
  it.each([
    { stock: -1 }, { stock: 1.2 }, { stock: "8" }, { stock: 2147483648 },
    { stock: null }, { low_stock_alert: -3 }, { low_stock_alert: undefined }, { price_cents: 100 },
  ])("rejects unsupported fields or counts %j", async (bad) => {
    expect((await stock(request({ ...change, ...bad }), context)).status).toBe(400);
    expect(writes).toHaveLength(0);
  });

  it("checks membership and version before writing", async () => {
    expect((await stock(request({ ...change, id: "foreign" }), context)).status).toBe(404);
    expect((await stock(request({ ...change, updated_at: "old" }), context)).status).toBe(409);
    expect(writes).toHaveLength(0);
  });

  it("guards the write against a concurrent sale and does not log a false success", async () => {
    result.data = null;
    expect((await stock(request(change), context)).status).toBe(409);
    expect(writes).toEqual([{
      table: "product_variants", fields: counts,
      filters: { product_id: product.id, id: color.id, updated_at: "v1" },
    }]);
    expect(writeAudit).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("allows zero stock and explicit removal of legacy overrides, then refreshes the storefront", async () => {
    current.data = { ...product, product_variants: [{ ...color, price_cents: 6000 }] };
    const response = await stock(request({ ...change, inherit: true, sku: "replaced" }), context);
    expect(await response.json()).toMatchObject({ ok: true, data: { updated_at: "new-version" } });
    expect(writes[0].fields).toEqual({ ...counts, price_cents: null });
    expect(writeAudit).toHaveBeenCalledWith(expect.objectContaining({
      action: "product.stock", entity_id: product.id,
      metadata: expect.objectContaining({ sku: color.sku, previous_stock: 4, stock: 0 }),
    }));
    expect(revalidatePath).toHaveBeenCalledWith("/shop");
    expect(revalidatePath).toHaveBeenCalledWith("/product/rose");
  });

  it("adds a normalized unique SKU inheriting the product price", async () => {
    const body = { ...version, ...counts, variant_name: "  Café  Noir ", sku: "spoofed" };
    expect((await addColor(request(body), context)).status).toBe(200);
    expect(writes[0].fields).toEqual({
      ...counts, product_id: product.id, variant_name: "Café Noir",
      sku: "LL-ROSE-CAFE-NOIR", price_cents: null, sort: 2,
    });
    expect((await addColor(request({ ...body, variant_name: "ivory" }), context)).status).toBe(400);
    expect(writes).toHaveLength(1);
    result = { data: null, error: { code: "23505" } };
    expect((await addColor(request(body), context)).status).toBe(400);
    expect(writeAudit).toHaveBeenCalledTimes(1);
  });
});

describe("product details and publication", () => {
  it("creates only a private draft with a safe slug", async () => {
    expect((await create(request({ ...draft, slug: "../rose" }))).status).toBe(400);
    expect((await create(request({ ...draft, active: true }))).status).toBe(200);
    expect(writes.map((w) => w.fields)).toEqual([{ ...draft, active: false }]);
  });

  it("merges known details without accepting visibility, slug or hidden metadata changes", async () => {
    const body = { ...version, active: true, slug: "other", metadata: { care: ["Hand wash"], personality: [] } };
    expect((await update(request(body), context)).status).toBe(200);
    expect(writes[0]).toEqual({
      table: "products", filters: { id: product.id, ...version },
      fields: { metadata: { ...product.metadata, care: ["Hand wash"] } },
    });
  });

  it("enforces price and comparison constraints and rejects an incompatible color price", async () => {
    expect(parseCents("48.09")).toBe(4809);
    expect(parseCents("48.999")).toBeNaN();
    for (const price_cents of [0, 1.2, null, "100", 7200]) {
      expect((await update(request({ ...version, price_cents, compare_at_cents: 7000 }), context)).status).toBe(400);
    }
    current.data = { ...product, product_variants: [{ ...color, price_cents: 6500 }] };
    expect((await update(request({ ...version, price_cents: 7000 }), context)).status).toBe(400);
    expect((await restore(request(version), context)).status).toBe(400);
    expect(writes).toHaveLength(0);
  });

  it("saves a product price for all colors and audits the change", async () => {
    expect((await update(request({ ...version, price_cents: 6100 }), context)).status).toBe(200);
    expect(writes[0].fields).toEqual({ price_cents: 6100 });
    expect(writeAudit).toHaveBeenCalledWith(expect.objectContaining({
      metadata: expect.objectContaining({ previous_price_cents: 5500, price_cents: 6100 }),
    }));
  });

  it("requires current versions and stocked colors to publish", async () => {
    expect((await archive(request({}), context)).status).toBe(409);
    expect((await archive(request(version), context)).status).toBe(200);
    expect((await restore(request(version), context)).status).toBe(200);
    current.data = { ...product, product_variants: [{ ...color, stock: 0 }] };
    expect((await restore(request(version), context)).status).toBe(400);
    expect(writes.map((w) => w.fields)).toEqual([{ active: false }, { active: true }]);
  });

  it("never confirms a failed write", async () => {
    result = { data: null, error: { code: "42501" } };
    expect((await update(request({ ...version, name: "Rose II" }), context)).status).toBe(503);
    expect(writeAudit).not.toHaveBeenCalled();
  });
});
