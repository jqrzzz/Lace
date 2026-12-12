import { getLaceDb } from "@/lib/db";
import { MOCK_ORDERS } from "./mock";
import { ORDER_SUMMARY_COLS, toOrderSummary, type OrderRow } from "./queries";
import type { OrderStatus, OrderSummary } from "./types";

export const PAGE_SIZE = 20;
export const MAX_SEARCH = 100;
export const ORDER_FILTERS = {
  all: "All orders",
  "to-ship": "To ship",
  paid: "Paid",
  processing: "Processing",
  pending: "Pending",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
  failed: "Failed",
} satisfies Record<OrderStatus | "all" | "to-ship", string>;

export type OrderParams = Record<string, string | string[] | undefined>;
type Filter = keyof typeof ORDER_FILTERS;
type Queue = { status: Filter; q: string; page: number };
type Results = { orders: OrderSummary[]; count: number };

export function orderQueue(params: OrderParams): Queue {
  const { status, q, page } = params;
  return {
    status: typeof status === "string" && Object.hasOwn(ORDER_FILTERS, status)
      ? status as Filter : "all",
    // PostgREST treats * as a wildcard. Only allow literal search terms.
    q: typeof q === "string" ? q.replace(/[*\s]+/g, " ").trim().slice(0, MAX_SEARCH) : "",
    page: typeof page === "string" && /^[1-9]\d{0,6}$/.test(page) ? Number(page) : 1,
  };
}

export function orderHref({ status, q, page }: Queue, number?: string) {
  const path = number ? `/admin/orders/${encodeURIComponent(number)}` : "/admin/orders";
  const params = new URLSearchParams();
  if (status !== "all") params.set("status", status);
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  return params.size ? `${path}?${params}` : path;
}

const SEARCH_FIELDS = ["order_number", "customer_name", "customer_email", "tracking_number"] as const;
const TO_SHIP: OrderStatus[] = ["paid", "processing"];

function searchFilter(q: string) {
  // Escape LIKE wildcards first, then quote each PostgREST or() value so
  // punctuation in a customer name cannot change the filter grammar.
  const value = q.replace(/[\\%_]/g, "\\$&").replace(/["\\]/g, "\\$&");
  return SEARCH_FIELDS.map((field) => `${field}.ilike."%${value}%"`).join(",");
}

export async function loadOrderQueue({ status, q, page }: Queue): Promise<Results | null> {
  const db = getLaceDb();
  const start = (page - 1) * PAGE_SIZE;
  const oldestFirst = status === "to-ship";
  const statuses = status === "all" ? null : status === "to-ship" ? TO_SHIP : [status];

  if (!db) {
    const needle = q.toLowerCase();
    const matches = MOCK_ORDERS.filter((order) =>
      (!statuses || statuses.includes(order.status)) &&
      SEARCH_FIELDS.some((field) => order[field]?.toLowerCase().includes(needle)),
    );
    if (oldestFirst) matches.reverse();
    return { orders: matches.slice(start, start + PAGE_SIZE), count: matches.length };
  }

  let query = db.from("orders").select(ORDER_SUMMARY_COLS, { count: "exact" });
  if (statuses) query = query.in("status", statuses);
  if (q) query = query.or(searchFilter(q));
  const { data, error, count } = await query
    .order("created_at", { ascending: oldestFirst })
    .order("id", { ascending: oldestFirst })
    .range(start, start + PAGE_SIZE - 1);
  // A filtered queue may shrink between clicks. Let the page reset its range.
  if (page > 1 && error?.code === "PGRST103") return { orders: [], count: 0 };
  if (error || !data || count === null) return null;
  return { orders: (data as OrderRow[]).map(toOrderSummary), count };
}
