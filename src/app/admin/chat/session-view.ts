import type { AgentMessage, ApprovalStatus } from "@/lib/lace/types";

export const composerLimit = 4000;

type Review = {
  status: ApprovalStatus;
  expires_at: string;
  executed_at: string | null;
  execution_result: { ok?: boolean } | null;
};

// Never imply completion just because a proposal was approved. Older rows
// could set executed_at before the action ran and have no verified outcome.
export function proposalLabel(review: Review, now: number) {
  switch (review.status) {
    case "approved":
      return review.executed_at && review.execution_result?.ok === true
        ? "Completed" : "Approved · Completion unconfirmed";
    case "pending": return Date.parse(review.expires_at) > now ? "Needs review" : "Expired";
    case "expired": return "Expired";
    case "denied": return "Denied";
    case "cancelled": return "Cancelled";
    default: return "Check status";
  }
}

// Source labels are enough for the transcript. Historical tool inputs and
// outputs can include private records, so keep them off the client.
export function transcriptMessage(message: AgentMessage): AgentMessage {
  const { id, session_id, role, turn, content, tool_name, approval_id, created_at } = message;
  return { id, session_id, role, turn, content: role === "tool" ? null : content, tool_name, approval_id, created_at };
}
