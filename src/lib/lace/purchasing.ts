// Values crossing the owner console boundary. Money is always USD cents.
export interface Supplier {
  id: string;
  name: string;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
  created_at: string;
}

export interface PurchaseVariant {
  id: string;
  sku: string;
  name: string;
  color: string;
  stock: number;
  low_stock_alert: number;
}

export type OrderStatus = "draft" | "ordered" | "received" | "cancelled";

interface DraftLine {
  variant_id: string;
  quantity: number;
  unit_cost_cents: number;
}

export interface PurchaseOrder {
  id: string;
  po_number: string;
  supplier_id: string;
  status: OrderStatus;
  total_cents: number;
  expected_on: string | null;
  notes: string | null;
  created_at: string;
  ordered_at: string | null;
  received_at: string | null;
  cancelled_at: string | null;
  purchase_order_items: (DraftLine & { sku: string })[];
}

export interface PurchasingData {
  suppliers: Supplier[];
  variants: PurchaseVariant[];
  orders: PurchaseOrder[];
}

export type PurchasingAction =
  | { type: "supplier"; name: string; contact_name: string; email: string; phone: string; notes: string }
  | { type: "draft"; supplier_id: string; expected_on: string; notes: string; items: DraftLine[] }
  | { type: "transition"; order_id: string; from: OrderStatus; to: OrderStatus };

export const statusLabel = {
  draft: "Draft", ordered: "Ordered", received: "Received", cancelled: "Cancelled",
};

export function canTransition(from: unknown, to: unknown) {
  return (from === "draft" && (to === "ordered" || to === "cancelled")) ||
    (from === "ordered" && (to === "received" || to === "cancelled"));
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);

const uuid = (v: unknown): v is string =>
  typeof v === "string" && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(v);

const positive = (v: unknown, limit: number): v is number =>
  typeof v === "number" && Number.isInteger(v) && v > 0 && v <= limit;

function optional(v: unknown, max: number) {
  if (v == null) return "";
  return typeof v === "string" && v.length <= max ? v.trim() : null;
}

// Rebuild the payload to ignore client totals, prices from other sources,
// arbitrary status fields and supplied actor IDs.
export function parsePurchasingAction(raw: unknown, demo = false): PurchasingAction | string {
  if (!isObject(raw)) return "Check the submitted fields.";
  if (raw.type === "transition") {
    const { order_id, from, to } = raw;
    if (!uuid(order_id) || !canTransition(from, to)) return "Choose a valid purchase order update.";
    return { type: "transition", order_id, from: from as OrderStatus, to: to as OrderStatus };
  }
  const notes = optional(raw.notes, 2000);
  if (notes === null) return "Use up to 2,000 characters for notes.";
  if (raw.type === "supplier") {
    const name = optional(raw.name, 120);
    const contact_name = optional(raw.contact_name, 120);
    const email = optional(raw.email, 254);
    const phone = optional(raw.phone, 50);
    if (!name || contact_name === null || phone === null) return "Check the supplier name and contact details.";
    if (email === null || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return "Check the email address.";
    return { type: "supplier", name, contact_name, email, phone, notes };
  }
  if (raw.type !== "draft" || !uuid(raw.supplier_id)) return "Select a supplier.";
  const expected_on = optional(raw.expected_on, 10);
  if (expected_on === null || (expected_on && (
    !/^[1-9]\d{3}-\d\d-\d\d$/.test(expected_on) ||
    !Number.isFinite(Date.parse(expected_on)) ||
    new Date(expected_on).toISOString().slice(0, 10) !== expected_on
  ))) return "Check the expected delivery date.";

  if (!Array.isArray(raw.items) || raw.items.length < 1 || raw.items.length > 50) return "Include 1 to 50 SKUs.";
  const seen = new Set<string>();
  const items: DraftLine[] = [];
  let total = 0;
  for (const line of raw.items) {
    if (!isObject(line) || typeof line.variant_id !== "string" || !(demo ? /^[a-z0-9-]{1,120}$/.test(line.variant_id) : uuid(line.variant_id))) return "Choose a SKU for each line.";
    const { variant_id, quantity, unit_cost_cents } = line;
    if (seen.has(variant_id.toLowerCase())) return "Use one line per SKU.";
    seen.add(variant_id.toLowerCase());
    if (!positive(quantity, 100000) || !positive(unit_cost_cents, 99999999)) return "Check each quantity and unit cost.";
    total += quantity * unit_cost_cents;
    if (total > 99999999) return "The order total cannot exceed $999,999.99.";
    items.push({ variant_id, quantity, unit_cost_cents });
  }
  return { type: "draft", supplier_id: raw.supplier_id, expected_on, notes, items };
}

export function unitCount(order: PurchaseOrder) {
  return order.purchase_order_items.reduce((sum, line) => sum + line.quantity, 0);
}

export function usd(cents: number) {
  return (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export function purchaseDate(value: string) {
  return new Date(value).toLocaleDateString("en-US", {
    month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
  });
}
