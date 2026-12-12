import type { OrderStatus } from "./types";

export const categories = [
  "Materials", "Labor", "Packaging", "Shipping", "Payment fees",
  "Mission gifts", "Marketing", "Overhead", "Other",
] as const;

export type Expense = {
  id: string;
  vendor: string;
  category: typeof categories[number];
  amount_cents: number;
  spent_on: string;
  memo: string;
  voided_at: string | null;
};

export type BookOrder = {
  id: string;
  order_number: string | null;
  created_at: string;
  status: OrderStatus;
  total_cents: number;
  shipping_cents: number;
  tax_cents: number;
  currency: string;
};

export type RefundEvent = {
  entity_id: string;
  metadata: {
    simulated?: boolean;
    amount_cents?: number;
    stripe_refund_id?: string | null;
  } | null;
};

export type Receipt = BookOrder & { refunded: number | null };
export const paidStatuses = ["paid", "processing", "shipped", "delivered", "refunded"];

export function validMonth(value: unknown): value is string {
  return typeof value === "string" && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(value);
}

export function monthBoundaries(month: string) {
  if (!validMonth(month)) throw new Error("Invalid month");
  const start = month + "-01";
  const date = new Date(start);
  date.setUTCMonth(date.getUTCMonth() + 1);
  const end = date.toISOString().slice(0, 10);
  date.setUTCDate(0);
  return { start, end, lastDay: date.toISOString().slice(0, 10) };
}

export function validId(value: unknown): value is string {
  return typeof value === "string" &&
    /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(value);
}

export function parseExpense(raw: unknown, today: string): Expense {
  if (!raw || typeof raw !== "object") throw new Error("Enter the expense details.");
  const { id, vendor, category, amount, spent_on, memo = "" } = raw as Record<string, unknown>;
  if (!validId(id)) throw new Error("Invalid entry ID.");
  if (typeof vendor !== "string" || !vendor.trim() || vendor.trim().length > 120 ||
    /[\r\n\u0000]/.test(vendor)) throw new Error("Enter a vendor name of up to 120 characters on one line.");
  if (typeof memo !== "string" || memo.trim().length > 500 || memo.includes("\0")) {
    throw new Error("Keep the memo to 500 characters or less.");
  }
  const selected = categories.find((option) => option === category);
  if (!selected) throw new Error("Choose an expense category.");
  if (typeof spent_on !== "string" || !/^[1-9]\d{3}-\d\d-\d\d$/.test(spent_on) ||
    !Number.isFinite(Date.parse(spent_on)) || new Date(spent_on).toISOString().slice(0, 10) !== spent_on ||
    spent_on > today) throw new Error("Choose a valid payment date through today.");
  if (typeof amount !== "string" || !/^\d{1,8}(\.\d{1,2})?$/.test(amount)) {
    throw new Error("Use dollars and up to two decimal places, such as 18.50.");
  }
  const [dollars, cents = ""] = amount.split(".");
  const amount_cents = Number(dollars) * 100 + Number(cents.padEnd(2, "0"));
  if (amount_cents <= 0 || amount_cents > 2147483647) throw new Error("Enter a positive amount up to $21,474,836.47.");
  return { id, vendor: vendor.trim(), category: selected, amount_cents, spent_on, memo: memo.trim(), voided_at: null };
}

// Attribute recorded refunds to the order's original month regardless of
// when they were requested. Older simulated refunds can change order status
// without moving money. Never treat status alone as a Stripe receipt.
export function applyRefunds(orders: BookOrder[], events: RefundEvent[] | null): Receipt[] {
  const seen = new Map<string, { order: string; amount: number }>();
  const totals = new Map<string, number>();
  const uncertain = new Set<string>();
  for (const { entity_id, metadata } of events ?? []) {
    if (metadata?.simulated === true) continue;
    const id = metadata?.stripe_refund_id;
    const amount = metadata?.amount_cents;
    if (metadata?.simulated !== false || typeof id !== "string" || !id.trim() ||
      typeof amount !== "number" || !Number.isSafeInteger(amount) || amount <= 0) {
      uncertain.add(entity_id);
      continue;
    }
    const prior = seen.get(id);
    if (prior) {
      if (prior.order !== entity_id || prior.amount !== amount) {
        uncertain.add(entity_id);
        uncertain.add(prior.order);
      }
      continue;
    }
    seen.set(id, { order: entity_id, amount });
    totals.set(entity_id, (totals.get(entity_id) ?? 0) + amount);
  }
  return orders.map((order) => {
    const amount = totals.get(order.id) ?? 0;
    const missing = events === null || uncertain.has(order.id) || amount > order.total_cents ||
      (order.status === "refunded" && amount !== order.total_cents);
    return { ...order, refunded: missing ? null : amount };
  });
}

function add(total: number, amount: number) {
  const value = total + amount;
  if (!Number.isSafeInteger(amount) || amount < 0 || !Number.isSafeInteger(value)) {
    throw new Error("Invalid ledger amount");
  }
  return value;
}

function retainedTax(order: Receipt) {
  if (order.refunded === null) return null;
  if (order.refunded === order.total_cents) return 0;
  // Stripe's total refund amount does not identify its tax component.
  return order.refunded > 0 && order.tax_cents > 0 ? null : order.tax_cents;
}

export function summarizeBooks(orders: Receipt[], expenses: Expense[]) {
  let grossCents = 0, shippingCents = 0, taxCents = 0, expensesCents = 0;
  let refundsCents: number | null = 0, retainedTaxCents: number | null = 0;
  for (const order of orders) {
    grossCents = add(grossCents, order.total_cents);
    shippingCents = add(shippingCents, order.shipping_cents);
    taxCents = add(taxCents, order.tax_cents);
    const tax = retainedTax(order);
    retainedTaxCents = tax === null || retainedTaxCents === null ? null : add(retainedTaxCents, tax);
    refundsCents = order.refunded === null || refundsCents === null ? null : add(refundsCents, order.refunded);
  }
  const byCategory: Partial<Record<Expense["category"], number>> = {};
  for (const expense of expenses) {
    if (expense.voided_at !== null) continue;
    expensesCents = add(expensesCents, expense.amount_cents);
    byCategory[expense.category] = add(byCategory[expense.category] ?? 0, expense.amount_cents);
  }
  const contributionCents = refundsCents === null || retainedTaxCents === null ? null :
    grossCents - refundsCents - retainedTaxCents - expensesCents;
  return { grossCents, shippingCents, taxCents, retainedTaxCents, refundsCents, expensesCents, contributionCents, byCategory };
}

export type BooksMonth = {
  month: string;
  demo: boolean;
  excludedCurrencies: number;
  orders: Receipt[];
  expenses: Expense[];
  summary: ReturnType<typeof summarizeBooks>;
};

function csvText(value: string) {
  // Spreadsheet applications may interpret leading formula operators even
  // in quoted fields. Prefix those text cells and keep each row on one line.
  const clean = value.replace(/[\r\n\t]/g, " ").replaceAll('"', '""');
  const guarded = /^[\s\p{Cf}]*[=+@\-＝＋＠－]/u.test(clean) ? "'" + clean : clean;
  return '"' + guarded + '"';
}
const decimal = (cents: number | null) => cents === null ? "Unavailable" : (cents / 100).toFixed(2);

export function booksCsv(report: BooksMonth) {
  const rows = ["Source,Date,Type,Order number,Vendor,Category,Memo,Gross USD,Shipping included USD,Tax included USD,Recorded refunds USD,Retained tax USD,Expenses USD,Contribution USD"];
  const source = report.demo ? "Sample" : "Store";
  for (const order of report.orders) {
    rows.push([
      source, new Date(order.created_at).toISOString().slice(0, 10), "Order", csvText(order.order_number ?? order.id),
      "", "", "", decimal(order.total_cents), decimal(order.shipping_cents), decimal(order.tax_cents),
      decimal(order.refunded), decimal(retainedTax(order)), "",
      decimal(summarizeBooks([order], []).contributionCents),
    ].join(","));
  }
  for (const entry of report.expenses) {
    if (entry.voided_at) continue;
    rows.push([
      source, entry.spent_on, "Expense", "", csvText(entry.vendor), csvText(entry.category),
      csvText(entry.memo), "", "", "", "", "", decimal(entry.amount_cents), decimal(-entry.amount_cents),
    ].join(","));
  }
  return rows.join("\r\n") + "\r\n";
}
