// Private projection for the staff console and its read-only Vela tool.
// Keep this object small enough to send in full to the model. Never spread
// a source row into it: shipment rows in particular carry personal data.
import { getLaceDb, type LaceServiceClient } from "@/lib/db";
import { readCatalog } from "./catalog-data";
import { getMissionTotals } from "./mission-data";
import { packingIssues } from "./shipping-batch";
import { loadShipping } from "./shipping-data";

const PREVIEW_SIZE = 5;

type Variant = { sku: string; stock: number; low_stock_alert: number };

async function* activeVariants(db: LaceServiceClient | null): AsyncGenerator<Variant> {
  if (!db) {
    const { products } = await readCatalog();
    for (const product of products) {
      if (product.active) yield* product.product_variants;
    }
    return;
  }

  // Count alerts against each variant's own threshold. Advance by the actual
  // row count in case PostgREST has a smaller limit than the batch size.
  let offset = 0;
  let expected: number | undefined;
  do {
    const { data, count, error } = await db.from("product_variants")
      .select("sku,stock,low_stock_alert,products!inner(active)", { count: "exact" })
      .eq("products.active", true)
      .order("sku")
      .range(offset, offset + 999);
    if (error || !data || count === null || !Number.isSafeInteger(count) ||
        (expected !== undefined && count !== expected) ||
        offset + data.length > count || (!data.length && offset < count)) {
      throw new Error("Incomplete stock counts.");
    }
    expected = count;
    yield* data;
    offset += data.length;
  } while (offset < expected);
}

async function stockAlerts(db: LaceServiceClient | null) {
  const alerts: { sku: string; stock: number; threshold: number }[] = [];
  let outOfStock = 0;
  let low = 0;
  for await (const { sku, stock, low_stock_alert: threshold } of activeVariants(db)) {
    if (!Number.isSafeInteger(stock) || stock < 0 || !Number.isSafeInteger(threshold) || threshold < 0) {
      throw new Error("Invalid stock counts.");
    }
    if (stock > threshold) continue;
    if (!sku?.trim() || sku.length > 100 || /[\r\n]/.test(sku)) throw new Error("Invalid SKU.");
    if (stock === 0) outOfStock++;
    else low++;
    alerts.push({ sku, stock, threshold });
    alerts.sort((a, b) => a.stock - b.stock || a.sku.localeCompare(b.sku, "en"));
    // The demo panel needs all initial alerts to recompute after a local receipt.
    if (db && alerts.length > PREVIEW_SIZE) alerts.pop();
  }
  return { outOfStock, low, alerts };
}

async function shippingQueue(db: LaceServiceClient | null) {
  const queue = await loadShipping(db, false, 1);
  if (!queue || !Number.isSafeInteger(queue.count) || queue.count < queue.orders.length ||
      (queue.count > 0 && !queue.orders.length)) return null;
  const oldest = queue.orders.slice(0, PREVIEW_SIZE).map((order) => {
    if (order.status !== "paid" && order.status !== "processing") throw new Error("Invalid shipping status.");
    const number = order.number.trim();
    if (number.length > 100 || /[\r\n]/.test(number)) throw new Error("Invalid order number.");
    return { number: number || null, status: order.status, issues: packingIssues(order) };
  });
  return { count: queue.count, oldest };
}

async function givingBacklog(db: LaceServiceClient | null) {
  const { counts, pending, assigned } = await getMissionTotals(db);
  return {
    pendingGifts: counts.pending, pendingVeils: pending,
    assignedGifts: counts.assigned, assignedVeils: assigned,
  };
}

// Failure in one area must not make the remaining answers unusable.
// null is unavailable, distinct from a successful read of an empty queue.
export async function getOperationsBrief({ allowDemo = false } = {}) {
  const db = getLaceDb();
  if (!db && !allowDemo) throw new Error("Store records are unavailable.");
  const [stock, shipping, giving] = await Promise.all([
    stockAlerts(db).catch(() => null),
    shippingQueue(db).catch(() => null),
    givingBacklog(db).catch(() => null),
  ]);

  return { demo: !db, asOf: new Date().toISOString(), stock, shipping, giving };
}

export type OperationsBrief = Awaited<ReturnType<typeof getOperationsBrief>>;
