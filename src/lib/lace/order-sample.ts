import { MOCK_CUSTOMERS } from "./mock";
import type { OrderFull } from "./types";

// Only for the disconnected console. Deliberately undeliverable address
// and sample SKUs keep a printed demo separate from a real shipment.
const SAMPLES: Record<string, [string, string, number]> = {
  "LL-2026-1042": ["Esperanza Veil", "Gold Ivory", 1],
  "LL-2026-1041": ["Hermosa Veil", "Ivory Floral", 2],
  "LL-2026-1040": ["Hermosa Veil", "Blush Floral", 1],
  "LL-2026-1039": ["Grace Veil", "Ivory", 1],
  "LL-2026-1038": ["Luz Veil", "White", 1],
  "LL-2026-1037": ["Rosa Veil", "Blush", 3],
};

export function samplePackingDetails(order: OrderFull): OrderFull {
  const sample = SAMPLES[order.order_number];
  if (!sample) return order;
  const [name, color, quantity] = sample;
  const gift = order.order_number === "LL-2026-1042";
  return {
    ...order,
    customer: MOCK_CUSTOMERS.find(c => c.email === order.customer.email) ?? order.customer,
    shipping_address: {
      name: gift ? "Sample Recipient" : order.customer.name,
      line1: "100 Sample Lane",
      line2: null,
      city: "Example City",
      state: "CA",
      zip: "00000",
      country: "US",
    },
    items: [{
      id: order.id + "-item",
      sku: "SAMPLE",
      name,
      variant_name: color,
      quantity,
      unit_price_cents: order.subtotal_cents / quantity,
      line_total_cents: order.subtotal_cents,
    }],
    is_gift: gift,
    gift_note: gift ? "For my sister, with love. Thinking of you every Sunday." : null,
  };
}
