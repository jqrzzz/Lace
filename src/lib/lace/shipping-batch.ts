import type { OrderItemRow, OrderShippingAddress, OrderStatus } from "./types";

export type ShippingItem = Pick<OrderItemRow, "sku" | "name" | "variant_name" | "quantity">;
export interface Shipment {
  id: string;
  number: string;
  status: OrderStatus;
  placed: string;
  shipped: string | null;
  address: OrderShippingAddress | null;
  items: ShippingItem[];
  gift: boolean;
  note: string | null;
  tracking: string | null;
  carrier: string | null;
  held: boolean;
}

export function packingIssues(order: Shipment): string[] {
  const issues: string[] = [];
  if (order.held) issues.push("Inventory hold");
  if (!order.number.trim()) issues.push("Missing order number");
  const a = order.address;
  if (!a?.name?.trim()) issues.push("Missing recipient");
  if (!a?.line1?.trim() || !a.city?.trim() || !a.zip?.trim() || !a.country?.trim()
    || (a.country.trim().toUpperCase() === "US" && !a.state?.trim())) {
    issues.push("Incomplete address");
  }
  if (!order.items.length) issues.push("Missing items");
  if (order.items.some(i => !i.sku?.trim() || !i.name?.trim() || !Number.isSafeInteger(i.quantity) || i.quantity < 1)) {
    issues.push("Check SKU, item name and quantity");
  }
  return issues;
}

export function readyToShip(order: Shipment) {
  return (order.status === "paid" || order.status === "processing") && !packingIssues(order).length;
}

export function pickList(orders: Shipment[]) {
  const bySku = new Map<string, {
    sku: string;
    descriptions: Set<string>;
    count: number;
    destinations: Map<string, number>;
  }>();
  for (const order of orders) {
    if (!readyToShip(order)) continue;
    for (const item of order.items) {
      const sku = item.sku!.trim();
      const line = bySku.get(sku) ?? {
        sku, descriptions: new Set<string>(), count: 0, destinations: new Map<string, number>(),
      };
      line.descriptions.add([item.name, item.variant_name].filter(Boolean).join(" · "));
      line.count += item.quantity;
      line.destinations.set(order.number, (line.destinations.get(order.number) ?? 0) + item.quantity);
      bySku.set(sku, line);
    }
  }
  return Array.from(bySku.values()).sort((a, b) => a.sku.localeCompare(b.sku));
}

export const CARRIERS = { usps: "USPS", ups: "UPS", fedex: "FedEx", dhl: "DHL", other: "Other" };

export function shipmentFields(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const { tracking_number, carrier } = input as Record<string, unknown>;
  if (tracking_number !== undefined && typeof tracking_number !== "string") return null;
  if (carrier !== undefined && typeof carrier !== "string") return null;
  const tracking = tracking_number?.trim();
  const service = carrier?.trim().toLowerCase();
  if (tracking && (tracking.length > 120 || /[\n\r]/.test(tracking))) return null;
  if (service && !Object.hasOwn(CARRIERS, service)) return null;
  return { tracking_number: tracking || undefined, carrier: service || undefined };
}
