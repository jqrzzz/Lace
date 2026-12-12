import { readPurchasingDemo } from "./purchasing-demo";
import type { RestockSnapshot } from "./replenishment";

// The sample orders in Purchasing include an open shipment on first visit.
// Start from original shelf stock on each render, including after a reset.
export function sampleDeliveries(sample: RestockSnapshot, raw: string | null): RestockSnapshot {
  if (!sample.demo) return sample;
  const variants = sample.items.map(row => ({
    id: row.sku, sku: row.sku, name: row.name, color: row.color,
    stock: row.stock, low_stock_alert: row.threshold,
  }));
  const counts = new Map(sample.items.map(row => [row.sku, { ...row }]));
  for (const order of readPurchasingDemo(variants, raw).orders) {
    for (const item of order.purchase_order_items) {
      const row = counts.get(item.sku);
      if (!row) continue;
      if (order.status === "ordered") row.inbound += item.quantity;
      if (order.status === "received") row.stock += item.quantity;
    }
  }
  return { ...sample, items: [...counts.values()] };
}
