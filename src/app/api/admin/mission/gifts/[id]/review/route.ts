import type { NextRequest } from "next/server";
import { z } from "zod";
import { getLaceDb } from "@/lib/db";
import { getAdminActor } from "@/lib/admin-auth";
import { fail, ok } from "@/lib/api";
import { decisionSchema, reviewSchema } from "@/lib/lace/mission-review";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const actor = await getAdminActor(req);
  if (!actor || actor.id === "demo") return fail("Sign in first.", { status: 401 });
  const { id } = await params;
  const parsed = decisionSchema.safeParse(await req.json().catch(() => null));
  if (!z.uuid().safeParse(id).success || !parsed.success) {
    return fail("Check the fields and confirmations.", { status: 400 });
  }
  const { decision, revision, ...fields } = parsed.data;
  if (actor.role !== "owner" && !(actor.role === "staff" && decision === "dispatch")) {
    return fail("You cannot make that change.", { status: 403 });
  }
  const db = getLaceDb();
  if (!db) return fail("Mission records are unavailable.", { status: 503 });

  const { data, error } = await db.rpc("record_mission_decision", {
    p_actor: actor.id, p_gift: id, p_revision: revision, p_decision: decision, p_fields: fields,
  });
  if (error?.code === "42501") return fail("You cannot make that change.", { status: 403 });
  if (error?.code === "LC409") return fail("This gift changed. Reload the list.", { status: 409 });
  if (error?.code === "22023") return fail("Check the evidence and release fields.", { status: 400 });
  const result = decision === "dispatch"
    ? z.object({ dispatched: z.literal(true) }).safeParse(data) : reviewSchema.safeParse(data);
  if (error || !result.success) return fail("Unable to confirm the change. Reload before retrying.", { status: 503 });
  return ok(result.data);
}
