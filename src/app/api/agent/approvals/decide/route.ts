import { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api";
import { approvalIssue } from "@/lib/agent/approval-policy";
import { decideApproval, executeApproval, OwnerRequired, type ApprovalReviewer } from "@/lib/agent/store";
import { actorLabel, getAdminActor } from "@/lib/admin-auth";

export async function POST(req: NextRequest) {
  try {
    const actor = await getAdminActor(req);
    if (!actor) return fail("Not signed in.", { status: 401 });
    if (actor.role !== "owner" && actor.role !== "staff") {
      return fail("Staff access required.", { status: 403 });
    }
    const body = await req.json().catch(() => null);
    const id = typeof body?.id === "string" ? body.id.trim() : "";
    const decision = body?.decision;
    const note = body?.note;
    if (!id || (decision !== "approved" && decision !== "denied") ||
        (note !== undefined && typeof note !== "string")) {
      return fail("Choose a request and a valid decision.", { status: 400 });
    }

    const reviewer: ApprovalReviewer = { id: actor.id, role: actor.role, label: actorLabel(actor) };
    const approval = await decideApproval(id, decision, reviewer, note);
    if (!approval) {
      return fail("This request is no longer pending or has expired. Refresh the queue.", { status: 409 });
    }
    if (decision === "denied") return ok({ approval, effects: [] });

    // Only execute the row returned by this request's conditional update.
    const result = await executeApproval(approval, reviewer);
    if (!result.ok) {
      const issue = approvalIssue(approval);
      const detail = approval.action_type === "refund_order" ? result.error : null;
      return fail(issue ?? detail ?? "Approval saved. Completion is unconfirmed. Check the store before taking further action.", {
        status: issue ? 422 : 502,
        code: "APPROVAL_UNCONFIRMED",
      });
    }
    return ok({ approval, effects: result.effects });
  } catch (error) {
    if (error instanceof OwnerRequired) {
      return fail("Only an owner can approve a money action.", { status: 403 });
    }
    return fail("Couldn’t confirm the outcome. Check approval history and store records before trying again.");
  }
}
