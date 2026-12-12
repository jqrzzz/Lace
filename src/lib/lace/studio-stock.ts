import type { CatalogProduct } from "./catalog-data";
import type { PurchaseOrder } from "./purchasing";

export function stockRows(products: CatalogProduct[]) {
  return products.flatMap(p => p.product_variants.map(v => ({
    id: v.id, sku: v.sku, name: p.name, color: v.variant_name, slug: p.slug,
    stock: v.stock, low_stock_alert: v.low_stock_alert, active: p.active,
    price: p.price_cents, preorder: !!p.metadata?.preOrder,
    priceConflict: v.price_cents != null && v.price_cents !== p.price_cents,
  })));
}

export type StockRow = ReturnType<typeof stockRows>[number];
export type Receipt = Pick<PurchaseOrder, "po_number" | "received_at"> & {
  purchase_order_items: { variant_id: string; unit_cost_cents: number }[];
};

export function latestCosts(receipts: Receipt[]) {
  const prices: Record<string, { date: string; po: string; cents: number }> = {};
  for (const { received_at, po_number, purchase_order_items } of receipts) {
    if (!received_at) continue;
    for (const item of purchase_order_items) {
      const prior = prices[item.variant_id];
      if (!prior || Date.parse(prior.date) < Date.parse(received_at)) {
        prices[item.variant_id] = { date: received_at, po: po_number, cents: item.unit_cost_cents };
      }
    }
  }
  return prices;
}
