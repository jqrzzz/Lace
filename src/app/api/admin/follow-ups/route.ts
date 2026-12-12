import type { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminActor } from "@/lib/admin-auth";
import { getLaceDb } from "@/lib/db";
import { ok, fail } from "@/lib/api";
import { parseDecision, parseStudioDraft } from "@/lib/studio/follow-ups-shared";

async function write(req: NextRequest, create: boolean) {
  const actor = await getAdminActor(req);
  if (!actor) return fail("Sign in to continue.", { status: 401 });
  if (actor.role !== "owner" || actor.id === "demo") return fail("Owner access required.", { status: 403 });
  const db = getLaceDb();
  if (!db) return fail("Follow-ups are unavailable.", { status: 503 });
  const body = await req.json().catch(() => null);
  const draft = create ? parseStudioDraft(body) : null;
  const decision = create ? null : parseDecision(body);
  if (!draft && !decision) return fail("Check your follow-up details.", { status: 400 });
  try {
    const { data, error } = decision
      ? await db.rpc("decide_studio_follow_up", {
          p_owner: actor.id, p_id: decision.id, p_revision: decision.revision, p_next: decision.next,
        })
      : await db.rpc("add_studio_follow_up", { p_owner: actor.id, p_key: null, p_draft: draft });
    if (error?.code === "42501") return fail("Owner access required.", { status: 403 });
    if (error?.code === "LC409") return fail("This task changed. Refresh the queue and check its status.", { status: 409 });
    if (error || typeof data?.id !== "string" || !data.id || (decision && data.id !== decision.id)) {
      throw new Error("Unconfirmed change.");
    }
    revalidatePath("/admin/follow-ups");
    return ok({ id: data.id, duplicate: data.duplicate === true });
  } catch {
    return fail("Couldn’t verify this change. Refresh to check the queue before retrying.", { status: 503 });
  }
}

export const POST = (req: NextRequest) => write(req, true);
export const PATCH = (req: NextRequest) => write(req, false);
