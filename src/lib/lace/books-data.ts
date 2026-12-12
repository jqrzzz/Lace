import { getAdminActorFromCookies } from "@/lib/admin-auth";
import { getLaceDb, isLaceDbConfigured, type LaceServiceClient } from "@/lib/db";
import { MOCK_ORDERS } from "./mock";
import {
  applyRefunds, monthBoundaries, paidStatuses, summarizeBooks,
  type BookOrder, type BooksMonth, type Expense, type RefundEvent,
} from "./books-ledger";

export class BooksAccessError extends Error {}

export const SAMPLE_MONTH = "2026-04";
const samples: Expense[] = [
  { id: "demo-3", spent_on: "2026-04-10", category: "Shipping", vendor: "Post office", amount_cents: 2460, memo: "Domestic postage", voided_at: null },
  { id: "demo-2", spent_on: "2026-04-08", category: "Packaging", vendor: "Paper studio", amount_cents: 3800, memo: "Tissue and tags", voided_at: null },
  { id: "demo-1", spent_on: "2026-04-03", category: "Materials", vendor: "Lace workshop", amount_cents: 11450, memo: "Ivory lace", voided_at: null },
];

// Exact counts and a deterministic order keep PostgREST's configured row
// limit from quietly truncating a monthly ledger.
type Result<T> = { data: T[] | null; count: number | null; error: unknown };
async function completeRows<T extends { id: string }>(
  select: (start: number, end: number) => PromiseLike<Result<T>>,
): Promise<T[]> {
  const result = new Map<string, T>();
  let total: number | undefined;
  do {
    const { data, count, error } = await select(result.size, result.size + 999);
    if (error || !Array.isArray(data) || count === null || !Number.isSafeInteger(count) ||
        count < 0 || (total !== undefined && count !== total) ||
        (!data.length && count > result.size) || result.size + data.length > count) {
      throw new Error("Incomplete books data");
    }
    total = count;
    for (const row of data) {
      if (!row.id || result.has(row.id)) throw new Error("Inconsistent ledger");
      result.set(row.id, row);
    }
  } while (result.size < total);
  return [...result.values()];
}

async function refundsForOrders(db: LaceServiceClient, orders: BookOrder[]) {
  const refunds: RefundEvent[] = [];
  // Keep the query URL bounded. Read all refund dates for this order
  // cohort rather than filtering by the audit event's month.
  for (let i = 0; i < orders.length; i += 100) {
    const ids = orders.slice(i, i + 100).map((o) => o.id);
    const events = await completeRows<RefundEvent & { id: string }>((start, end) =>
      db.from("audit_log").select("id, entity_id, metadata", { count: "exact" })
        .eq("action", "order.refund").eq("entity_type", "order").in("entity_id", ids)
        .order("id").range(start, end));
    refunds.push(...events);
  }
  return refunds;
}

export async function getBooksMonth(month: string): Promise<BooksMonth> {
  const { start, end } = monthBoundaries(month);
  if (!isLaceDbConfigured()) {
    const orders = MOCK_ORDERS.filter((o) => o.created_at.startsWith(month)).map(
      ({ id, order_number, created_at, status, total_cents }) => ({
        id, order_number, created_at, status, total_cents,
        currency: "USD", shipping_cents: 0, tax_cents: 0, refunded: 0,
      }),
    );
    const expenses = samples.filter((e) => e.spent_on.startsWith(month));
    return { demo: true, month, orders, expenses, excludedCurrencies: 0, summary: summarizeBooks(orders, expenses) };
  }

  // The shared admin layout also permits staff. Check again immediately
  // before querying owner-only records, including on direct page requests.
  const actor = await getAdminActorFromCookies();
  if (actor?.role !== "owner") throw new BooksAccessError();
  const db = getLaceDb();
  if (!db) throw new Error("Books database unavailable");
  const [rows, expenses] = await Promise.all([
    completeRows<BookOrder>((from, to) => db.from("orders")
      .select("id, order_number, created_at, status, total_cents, shipping_cents, tax_cents, currency", { count: "exact" })
      .in("status", paidStatuses)
      .gte("created_at", start + "T00:00:00Z").lt("created_at", end + "T00:00:00Z")
      .order("created_at", { ascending: false }).order("id").range(from, to)),
    completeRows<Expense>((from, to) => db.from("book_expenses")
      .select("id, spent_on, vendor, category, amount_cents, memo, voided_at", { count: "exact" })
      .gte("spent_on", start).lt("spent_on", end)
      .order("spent_on", { ascending: false }).order("id").range(from, to)),
  ]);
  const usd = rows.filter((order) => order.currency.toUpperCase() === "USD");
  const events = await refundsForOrders(db, usd).catch(() => null);
  const orders = applyRefunds(usd, events);
  return {
    demo: false, month, orders, expenses, excludedCurrencies: rows.length - usd.length,
    summary: summarizeBooks(orders, expenses),
  };
}
