import type { ApprovalRow } from "@/lib/lace/types";
import { ALL_TOOLS } from "./tools";

// A saved risk label can be wrong. The database claim and the console must
// also enforce the action's classification in the current tool catalog.
export const MONEY_ACTIONS = ALL_TOOLS.filter(tool => tool.risk === "money").map(tool => tool.name);

export function isMoneyApproval(row: Pick<ApprovalRow, "action_type" | "risk">) {
  return row.risk === "money" || MONEY_ACTIONS.includes(row.action_type);
}

export const SUPPORTED_ACTIONS = new Set([
  "mark_order_shipped", "add_tracking_number", "assign_mission_gift",
  "mark_gift_delivered", "tag_customer", "draft_inbox_reply", "refund_order",
]);

export function approvalIssue(row: ApprovalRow): string | null {
  if (!SUPPORTED_ACTIONS.has(row.action_type)) return "This action is unavailable in the console.";
  if (row.action_type !== "refund_order") return null;

  const payload = row.action_payload;
  if (Object.hasOwn(payload, "amount_cents") && (
    typeof payload.amount_cents !== "number" || !Number.isSafeInteger(payload.amount_cents) || payload.amount_cents <= 0
  )) {
    return "Invalid refund amount. Request a new proposal with a positive whole number of cents.";
  }
  if (typeof payload.order_number !== "string" || !payload.order_number.trim() ||
      typeof payload.reason !== "string" || !payload.reason.trim()) {
    return "A refund needs an order number and a reason.";
  }
  return null;
}
