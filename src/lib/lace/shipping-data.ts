import type { LaceServiceClient } from "@/lib/db";
import { MOCK_ORDERS } from "./mock";
import { samplePackingDetails } from "./order-sample";
import { getOrderFull } from "./queries";
import type { Shipment, ShippingItem } from "./shipping-batch";
import type { OrderShippingAddress, OrderStatus } from "./types";

export const SHIPPING_PAGE_SIZE = 25;

// Project only the data needed on the packing table. No buyer email, prices,
// payment identifiers, internal notes or raw order metadata cross this boundary.
const COLUMNS = `
  id, order_number, status, created_at, shipped_at, carrier, tracking_number,
  shipping_address, gift_note, gift_flag:metadata->stripe_session_metadata->>is_gift,
  inventory_issues:metadata->inventory_issues,
  order_items (sku, name, variant_name, quantity)
`;

interface ShippingRow {
  id: string;
  order_number: string | null;
  status: OrderStatus;
  created_at: string;
  shipped_at: string | null;
  carrier: string | null;
  tracking_number: string | null;
  shipping_address: OrderShippingAddress | null;
  gift_note: string | null;
  gift_flag: string | null;
  inventory_issues: unknown;
  order_items: ShippingItem[] | null;
}

function toShipment(row: ShippingRow): Shipment {
  const clean = (s: unknown) => typeof s === "string" ? s.trim() || null : null;
  const a = row.shipping_address;
  return {
    id: row.id,
    number: row.order_number ?? "",
    status: row.status,
    placed: row.created_at,
    shipped: row.shipped_at,
    tracking: clean(row.tracking_number),
    carrier: clean(row.carrier),
    address: a && {
      name: clean(a.name), line1: clean(a.line1), line2: clean(a.line2),
      city: clean(a.city), state: clean(a.state), zip: clean(a.zip), country: clean(a.country),
    },
    gift: row.gift_flag === "true" || Boolean(row.gift_note),
    note: row.gift_note,
    held: Array.isArray(row.inventory_issues) && row.inventory_issues.length > 0,
    items: row.order_items ?? [],
  };
}

async function sampleShipments(statuses: OrderStatus[]) {
  const rows = MOCK_ORDERS.filter(order => statuses.includes(order.status));
  if (!statuses.includes("shipped")) rows.reverse();
  return Promise.all(rows.map(async (row) => {
    const order = samplePackingDetails((await getOrderFull(row.order_number))!);
    return toShipment({
      ...order, gift_flag: String(order.is_gift), inventory_issues: null,
      order_items: order.items.map(({ name, variant_name, quantity }) => ({
        name, variant_name, quantity,
        sku: `SAMPLE-${variant_name?.toUpperCase().replaceAll(" ", "-")}`,
      })),
    });
  }));
}

export async function loadShipping(db: LaceServiceClient | null, shipped: boolean, page: number) {
  const statuses: OrderStatus[] = shipped ? ["shipped"] : ["paid", "processing"];
  const offset = (page - 1) * SHIPPING_PAGE_SIZE;
  if (!db) {
    const samples = await sampleShipments(statuses);
    return { orders: samples.slice(offset, offset + SHIPPING_PAGE_SIZE), count: samples.length };
  }
  const { data, count, error } = await db.from("orders")
    .select(COLUMNS, { count: "exact" })
    .in("status", statuses)
    .order(shipped ? "shipped_at" : "created_at", { ascending: !shipped, nullsFirst: false })
    .order("id")
    .range(offset, offset + SHIPPING_PAGE_SIZE - 1);
  if (page > 1 && error?.code === "PGRST103") return { orders: [], count: 0 };
  if (error || !data || count === null) return null;
  return { orders: (data as unknown as ShippingRow[]).map(toShipment), count };
}
