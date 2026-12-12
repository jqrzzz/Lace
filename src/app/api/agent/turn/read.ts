import { getOperationsBrief } from "@/lib/lace/operations-brief";
import { loadOrderQueue, orderQueue } from "@/lib/lace/order-queue";
import { getOrder, getTodayBriefing, listCustomers, listInbox, listMissionRecipients } from "@/lib/lace/queries";
import type { InboxStatus, OrderSummary } from "@/lib/lace/types";
import { readStudioReport } from "@/lib/studio/reports";

function orderFacts(order: OrderSummary) {
  return {
    order_number: order.order_number, status: order.status, created_at: order.created_at,
    total_cents: order.total_cents, item_count: order.item_count, inventory_hold: !!order.inventory_hold,
    shipped_at: order.shipped_at, tracking_number: order.tracking_number,
  };
}

async function orders(input: Record<string, unknown>) {
  const query = orderQueue({ q: input.search as string | undefined, status: input.status as string | undefined });
  const limit = (input.limit as number) ?? 10;
  const rows: OrderSummary[] = [];
  let count = 0;
  do {
    const result = await loadOrderQueue(query);
    if (!result || (query.page > 1 && result.count !== count)) throw new Error("Order results changed");
    count = result.count;
    rows.push(...result.orders);
    if (!result.orders.length) break;
    query.page++;
  } while (rows.length < Math.min(count, limit));
  return { count, orders: rows.slice(0, limit).map(orderFacts) };
}

// Positive field selection keeps private columns, recipient/contact details,
// internal notes and prior reply drafts out of model context.
export const readers = {
  list_orders: orders,
  async get_order(input: Record<string, unknown>) {
    const row = await getOrder(input.order_number as string);
    return row ? orderFacts(row) : { unavailable: true };
  },
  async list_customers(input: Record<string, unknown>) {
    const rows = await listCustomers({
      requireResult: true,
      search: input.search as string | undefined,
      limit: (input.limit as number) ?? 10,
    });
    return { customers: rows.map(({ id, name, total_orders, total_spent_cents, last_ordered_at }) =>
      ({ id, name, total_orders, total_spent_cents, last_ordered_at })) };
  },
  async list_inbox(input: Record<string, unknown>) {
    const id = input.message_id as string | undefined;
    const rows = await listInbox((input.status as InboxStatus | undefined) ?? (id ? undefined : "new"), id, 8);
    return {
      preview: !id,
      messages: rows.filter(m => !(m.tags?.includes("traveler") || m.tags?.includes("church-request")) && (!id || m.id === id)).slice(0, 8).map(
        ({ id, subject, message, status, created_at }) =>
          ({ id, subject: subject?.slice(0, 140), message: message.slice(0, 1200), status, created_at }),
      ),
    };
  },
  async list_mission_recipients() {
    const rows = await listMissionRecipients();
    return { recipients: rows.slice(0, 30), truncated: rows.length > 30 };
  },
  briefing_today: () => getTodayBriefing(),
  operations_brief: () => getOperationsBrief(),
  restock_plan: () => readStudioReport("restock_plan"),
  sales_snapshot: () => readStudioReport("sales_snapshot"),
};

export async function readForModel(name: string, input: Record<string, unknown>) {
  if (!Object.hasOwn(readers, name)) throw new Error("Unknown read");
  const report = await readers[name as keyof typeof readers](input);
  const content = JSON.stringify(report);
  // Never split a JSON result mid-record. Oversized sources fail individually.
  if (!content || content.length > 24_000) throw new Error("Incomplete read");
  return {
    content,
    inboxIds: name === "list_inbox" && "messages" in report ? report.messages.map(m => m.id) : [],
    // Search strings and raw customer, order and inbox data are intentionally
    // excluded from the persistent chat log and browser response.
    stored: ["operations_brief", "restock_plan", "sales_snapshot"].includes(name)
      ? report as Record<string, unknown> : { source: name },
  };
}
