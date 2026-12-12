import { getLaceDb } from "@/lib/db";
import { readCatalog } from "./catalog-data";
import { restockReport, type RestockSnapshot } from "./replenishment";
import { sampleDeliveries } from "./replenishment-demo";

// Illustrative unit sales for the sample catalog, independent of mock orders.
const sampleUnits = [12, 10, 6, 15, 9, 5, 9, 6, 8, 7, 6, 2, 10, 14, 0];

export async function getRestockSnapshot({ allowDemo = false } = {}): Promise<RestockSnapshot> {
  const db = getLaceDb();
  if (!db) {
    if (!allowDemo) throw new Error("Store records are unavailable.");
    const { products, demo } = await readCatalog();
    if (!demo) throw new Error("Unexpected catalog source.");
    let index = 0;
    const items = products.filter(p => p.active).flatMap(p => p.product_variants.map(v => ({
      sku: v.sku, name: p.name, color: v.variant_name,
      stock: v.stock, threshold: v.low_stock_alert, sold: sampleUnits[index++] ?? 0, held: 0, inbound: 0,
    })));
    return { demo: true, asOf: new Date().toISOString(), unmatchedHolds: 0, items };
  }

  const { data, error } = await db.rpc("replenishment_snapshot");
  if (error || !Array.isArray(data?.items) || typeof data.asOf !== "string" || !Number.isFinite(Date.parse(data.asOf))) {
    throw new Error("Couldn’t verify the restock figures.");
  }
  // Explicitly select each field so additions to the RPC can never expand
  // the signed-in staff page, Vela tool or third-party response.
  const items = (data.items as RestockSnapshot["items"]).map(row => {
    if (typeof row.name !== "string" || typeof row.color !== "string") throw new Error("Invalid catalog row.");
    const { name, color, sku, stock, threshold, sold, held, inbound } = row;
    return { name, color, sku, stock, threshold, sold, held, inbound };
  });
  return { demo: false, asOf: new Date(data.asOf).toISOString(), unmatchedHolds: data.unmatchedHolds, items };
}

export async function getRestockPlan({ allowDemo = false } = {}) {
  const snapshot = await getRestockSnapshot({ allowDemo });
  return restockReport(sampleDeliveries(snapshot, null));
}
