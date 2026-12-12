import {
  canTransition, parsePurchasingAction,
  type PurchaseOrder, type PurchasingAction, type PurchasingData, type PurchaseVariant,
} from "./purchasing";

const KEY = "lace:purchasing-demo:v1";
type Ledger = Pick<PurchasingData, "suppliers" | "orders">;

function samples(variants: PurchaseVariant[]): Ledger {
  const created_at = "2026-02-04T12:00:00Z";
  const suppliers = ["Laurel Lace Studio", "Olive Thread Co."].map((name, i) => ({
    id: `00000000-0000-4000-8000-00000000000${i}`, name, contact_name: null,
    email: "orders@" + (i ? "olivethread" : "laurellace") + ".example", phone: null, notes: null, created_at,
  }));
  const low = variants.filter((v) => v.stock <= v.low_stock_alert).slice(0, 2);
  const orders = low.map((v, i): PurchaseOrder => ({
    id: `10000000-0000-4000-8000-00000000000${i}`,
    po_number: `SAMPLE-${1000 + low.length - i}`, status: i ? "draft" : "ordered", supplier_id: suppliers[i].id,
    created_at, ordered_at: i ? null : created_at, received_at: null, cancelled_at: null,
    expected_on: null, total_cents: 8 * 1450, notes: null,
    purchase_order_items: [{ variant_id: v.id, sku: v.sku, quantity: 8, unit_cost_cents: 1450 }],
  }));
  return { orders, suppliers };
}

function validDate(value: unknown) {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

// Browser storage may be disabled, corrupted or left over from an earlier version.
// Never let malformed receipts change the stock or cost figures on other pages.
export function getDemoSnapshot() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function load(raw = getDemoSnapshot()): Ledger | null {
  if (!raw) return null;
  try {
    const data: Ledger = JSON.parse(raw);
    if (!Array.isArray(data.suppliers) || !Array.isArray(data.orders)) return null;
    const supplierIds = new Set(data.suppliers.map((s) => s.id));
    if (supplierIds.size !== data.suppliers.length) return null;
    for (const supplier of data.suppliers) {
      if (!validDate(supplier.created_at) || typeof supplier.id !== "string" ||
          typeof parsePurchasingAction({ ...supplier, type: "supplier" }) === "string") return null;
    }
    const ids = new Set();
    for (const order of data.orders) {
      const items = order.purchase_order_items;
      if (typeof order.id !== "string" || ids.has(order.id) || typeof order.po_number !== "string" ||
          !supplierIds.has(order.supplier_id) ||
          !["draft", "ordered", "received", "cancelled"].includes(order.status) ||
          !validDate(order.created_at) ||
          [order.ordered_at, order.received_at, order.cancelled_at].some((d) => d !== null && !validDate(d)) ||
          (order.status === "received") !== !!order.received_at ||
          (order.status === "cancelled") !== !!order.cancelled_at ||
          (order.status !== "cancelled" && (order.status !== "draft") !== !!order.ordered_at) ||
          typeof parsePurchasingAction({ ...order, type: "draft", items }, true) === "string" ||
          items.some((i) => typeof i.sku !== "string") ||
          order.total_cents !== items.reduce((n, i) => n + i.quantity * i.unit_cost_cents, 0)) return null;
      ids.add(order.id);
    }
    return data;
  } catch {
    return null;
  }
}

export function getDemoPurchases(): PurchaseOrder[] {
  return load()?.orders ?? [];
}

export function savePurchasingDemo(data: Ledger | null) {
  if (data) window.localStorage.setItem(KEY, JSON.stringify({ orders: data.orders, suppliers: data.suppliers }));
  else window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event("lace:purchasing-demo"));
}

function withStock(variants: PurchaseVariant[], ledger: Ledger): PurchasingData {
  const received = new Map<string, number>();
  for (const order of ledger.orders) {
    if (order.status !== "received") continue;
    for (const { variant_id, quantity } of order.purchase_order_items) {
      received.set(variant_id, (received.get(variant_id) ?? 0) + quantity);
    }
  }
  return { ...ledger, variants: variants.map((v) => ({ ...v, stock: v.stock + (received.get(v.id) ?? 0) })) };
}

export function readPurchasingDemo(variants: PurchaseVariant[], snapshot = getDemoSnapshot()) {
  return withStock(variants, load(snapshot) ?? samples(variants));
}

// Recompute from the base catalog so restoring the page never adds units twice.
export function simulatePurchase(base: PurchaseVariant[], ledger: Ledger, action: PurchasingAction): PurchasingData {
  const now = new Date().toISOString();
  const { suppliers, orders } = ledger;
  if (action.type === "supplier") {
    if (suppliers.some((s) => s.name.toLowerCase() === action.name.toLowerCase())) {
      throw new Error("There’s already a supplier with that name.");
    }
    const { name, contact_name, email, phone, notes } = action;
    const supplier = { id: crypto.randomUUID(), name, contact_name, email, phone, notes, created_at: now };
    return withStock(base, { suppliers: [supplier, ...suppliers], orders });
  }
  if (action.type === "draft") {
    if (!suppliers.some((s) => s.id === action.supplier_id)) throw new Error("Choose a supplier.");
    const items = action.items.map((item) => {
      const v = base.find((v) => v.id === item.variant_id);
      if (!v) throw new Error("Choose a listed SKU.");
      return { ...item, sku: v.sku };
    });
    const order: PurchaseOrder = {
      id: crypto.randomUUID(), po_number: "SAMPLE-" + (1001 + orders.length), status: "draft",
      supplier_id: action.supplier_id, expected_on: action.expected_on || null, notes: action.notes,
      created_at: now, ordered_at: null, received_at: null, cancelled_at: null,
      total_cents: items.reduce((n, i) => n + i.quantity * i.unit_cost_cents, 0), purchase_order_items: items,
    };
    return withStock(base, { suppliers, orders: [order, ...orders] });
  }
  const existing = orders.find((o) => o.id === action.order_id);
  if (!existing || existing.status !== action.from || !canTransition(existing.status, action.to)) {
    throw new Error("This order changed. Reload the page to check its status.");
  }
  const updated = { ...existing, status: action.to, [action.to + "_at"]: now };
  return withStock(base, { suppliers, orders: orders.map((o) => o.id === existing.id ? updated : o) });
}
