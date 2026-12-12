import { NextRequest } from "next/server";
import { getLaceDb } from "@/lib/db";
import { getAdminActor } from "@/lib/admin-auth";
import { fail, ok } from "@/lib/api";

const unavailable = () => fail("Queue counts are unavailable.", { status: 503 });

export async function GET(req: NextRequest) {
  const actor = await getAdminActor(req);
  if (!actor) return fail("Not signed in.", { status: 401 });
  if (actor.role === "viewer") return fail("Staff access required.", { status: 403 });

  const db = getLaceDb();
  if (!db) return unavailable();

  // Only request counts. The inbox badge includes private Traveler notes
  // without sending the contents to the sidebar.
  const [approvals, inbox, mission] = await Promise.all([
    db
      .from("agent_approvals")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
    db
      .from("contact_messages")
      .select("id", { count: "exact", head: true })
      .eq("status", "new"),
    db
      .from("mission_gifts")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
  ]);
  if ([approvals, inbox, mission].some((q) => q.error || q.count === null)) {
    return unavailable();
  }
  return ok({
    counts: {
      approvals_pending: approvals.count,
      inbox_new: inbox.count,
      mission_pending: mission.count,
    },
  });
}
