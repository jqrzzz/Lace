import { parseStudioDraft, type FollowUp } from "@/lib/studio/follow-ups-shared";
import type { CustomerFull } from "@/lib/lace/types";

export const reasons = {
  reply: "Check the latest conversation and prepare a reply",
  packing: "Check the latest order before dispatch",
  delivery: "Review tracking and any delivery issues",
  returns: "Review the return or refund with the owner",
  care: "Review the customer’s veil care question",
};

export function careSummary(customer: Pick<CustomerFull,"orders"|"inbox_messages">) {
  const waiting = customer.inbox_messages.filter(m => m.status === "new" || m.status === "drafted")
    .sort((a,b) => a.created_at.localeCompare(b.created_at));
  const open = customer.orders.filter(order => ["paid","processing","shipped"].includes(order.status));
  const reason: keyof typeof reasons = waiting.length ? "reply" : !open.length ? "care" :
    open[0].status === "shipped" ? "delivery" : "packing";
  return {waiting, open, reason};
}

const path = /^\/admin\/customers\/(?:mock-c-\d+|[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12})$/i;
export function makeReminder(id: string, reason: string, dueOn: string, requestId: string) {
  const url = "/admin/customers/" + id;
  if (!Object.hasOwn(reasons,reason) || !path.test(url)) return null;
  return parseStudioDraft({ requestId, topic:"customer", title:reasons[reason as keyof typeof reasons], details:url, dueOn });
}
export function reminderPath(item: Pick<FollowUp,"source"|"topic"|"details">) {
  return item.topic === "customer" && item.source === "owner" && path.test(item.details) ? item.details : null;
}

export type RecentTask = Pick<FollowUp, "id" | "status" | "title" | "updated_at" | "due_on">;
export const recentLimit = 5;
export function recentReminders(rows: FollowUp[], id: string): RecentTask[] {
  return rows.filter(row => reminderPath(row) === "/admin/customers/" + id)
    .sort((a,b) => b.updated_at.localeCompare(a.updated_at))
    .slice(0,recentLimit);
}
