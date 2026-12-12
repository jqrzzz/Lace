import type { OrderFull, OrderShippingAddress } from "./types";

export function formatAddress(address: OrderShippingAddress | null): string {
  if (!address) return "";
  return [
    address.name,
    address.line1,
    address.line2,
    [address.city, [address.state, address.zip].filter(Boolean).join(" ")].filter(Boolean).join(", "),
    address.country,
  ].filter(Boolean).join("\n");
}

export function missingPackingInfo(order: OrderFull): string[] {
  const a = order.shipping_address;
  const missing: string[] = [];
  if (!a?.name?.trim()) missing.push("recipient name");
  if (
    !a?.line1?.trim() || !a.city?.trim() || !a.zip?.trim() ||
    !a.country?.trim() || (a.country.trim().toUpperCase() === "US" && !a.state?.trim())
  ) missing.push("shipping address");
  if (!order.items.length) missing.push("order items");
  if (order.items.some(i => !i.name?.trim() || !i.sku?.trim() || !Number.isSafeInteger(i.quantity) || i.quantity < 1)) {
    missing.push("SKU, item name or quantity");
  }
  return missing;
}

export function trackingUrl(carrier: string | null, number: string | null) {
  if (!number?.trim()) return null;
  const code = encodeURIComponent(number.trim());
  switch (carrier?.trim().toLowerCase()) {
    case "usps": return `https://tools.usps.com/go/TrackConfirmAction?tLabels=${code}`;
    case "ups": return `https://www.ups.com/track?tracknum=${code}`;
    case "fedex": return `https://www.fedex.com/fedextrack/?trknbr=${code}`;
    case "dhl": return `https://www.dhl.com/us-en/home/tracking.html?tracking-id=${code}`;
    default: return null;
  }
}
