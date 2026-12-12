import { revalidatePath } from "next/cache";
import type { NextRequest } from "next/server";
import { getAdminActor } from "@/lib/admin-auth";
import { fail, ok } from "@/lib/api";
import { getLaceDb } from "@/lib/db";
import { batchRecord, productionAction } from "@/lib/lace/production";

export async function POST(req: NextRequest) {
  const actor = await getAdminActor(req);
  if (!actor) return fail("Sign in to manage production.", { status: 401 });
  if (actor.role !== "owner" || actor.id === "demo") return fail("Only an owner can manage production.", { status: 403 });
  const db = getLaceDb();
  if (!db) return fail("Production is unavailable.", { status: 503 });
  const action = productionAction.safeParse(await req.json().catch(() => null));
  if (!action.success) return fail("Check the sample, quotes and quantities.", { status: 400 });
  const { data, error } = await db.rpc("record_production", { p_actor_id: actor.id, p_action: action.data });
  const result = batchRecord.safeParse(data);
  if (error || !result.success || action.data.id !== result.data.id || action.data.revision + 1 !== result.data.revision) {
    switch (error?.code) {
      case "42501": return fail("Only an owner can manage production.", { status: 403 });
      case "23505":
      case "LC409": return fail("This batch changed. Reload before continuing.", { status: 409 });
      case "23514":
      case "22023": return fail("Check the sample, quotes and quantities.", { status: 400 });
      default: return fail("Couldn’t verify this change. Reload to check the batch.", { status: 503 });
    }
  }
  revalidatePath("/admin/production");
  return ok(result.data);
}
