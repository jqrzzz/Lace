import { getAdminActorFromCookies } from "@/lib/admin-auth";
import { getLaceDb, isLaceDbConfigured, type LaceServiceClient } from "@/lib/db";
import { readCatalog } from "./catalog-data";
import type { PurchaseOrder, PurchasingData, Supplier } from "./purchasing";

const orderColumns = `id, po_number, supplier_id, status, total_cents, expected_on, notes,
  created_at, ordered_at, received_at, cancelled_at,
  purchase_order_items (variant_id, sku, quantity, unit_cost_cents)`;
const supplierColumns = "id, name, contact_name, email, phone, notes, created_at";

// PostgREST caps result sets. Refuse incomplete data if the ledger changes
// during pagination, rather than silently dropping an outstanding order.
async function rows<T extends { id: string }>(db: LaceServiceClient, table: string, columns: string) {
  const result: T[] = [];
  let expected: number | null = null;
  do {
    const { data, error, count } = await db.from(table).select(columns, { count: "exact" })
      .order("created_at", { ascending: false }).order("id").range(result.length, result.length + 499);
    if (error || !data || count == null || (expected !== null && count !== expected) || (count && !data.length)) {
      throw new Error("Couldn’t read the full purchasing ledger.");
    }
    expected = count;
    result.push(...data as unknown as T[]);
  } while (result.length < expected);
  if (new Set(result.map((row) => row.id)).size !== expected) throw new Error("The ledger changed while loading.");
  return result;
}

export async function readPurchasing(): Promise<{ demo: boolean; data: PurchasingData } | null> {
  const live = isLaceDbConfigured();
  if (live) {
    const actor = await getAdminActorFromCookies();
    if (!actor || actor.role !== "owner" || actor.id === "demo") return null;
  }
  const catalog = await readCatalog();
  if (catalog.demo === live) throw new Error("Unavailable catalog.");
  const variants = catalog.products.flatMap((product) => product.product_variants.map((v) => ({
    id: v.id, sku: v.sku, stock: v.stock, low_stock_alert: v.low_stock_alert,
    name: product.name, color: v.variant_name,
  })));
  if (!live) return { demo: true, data: { suppliers: [], orders: [], variants } };

  const db = getLaceDb();
  if (!db) throw new Error("Purchasing is unavailable.");
  const [suppliers, orders] = await Promise.all([
    rows<Supplier>(db, "suppliers", supplierColumns),
    rows<PurchaseOrder>(db, "purchase_orders", orderColumns),
  ]);
  const known = new Set(suppliers.map((s) => s.id));
  for (const order of orders) {
    const sum = order.purchase_order_items.reduce((n, item) => n + item.unit_cost_cents * item.quantity, 0);
    if (!known.has(order.supplier_id) || sum !== order.total_cents) throw new Error("Incomplete purchase order.");
  }
  return { demo: false, data: { suppliers, orders, variants } };
}
