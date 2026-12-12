import type { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminActor } from "@/lib/admin-auth";
import { fail, ok } from "@/lib/api";
import { getLaceDb } from "@/lib/db";
import { readCosts } from "@/lib/lace/unit-costs";

export async function POST(req: NextRequest) {
  const actor = await getAdminActor(req);
  if (!actor) return fail("Sign in to continue.", { status: 401 });
  if (actor.role !== "owner" || actor.id === "demo") return fail("Only owners can save costs.", { status: 403 });
  const body = await req.json().catch(() => null);
  const values = readCosts(body?.values);
  if (!values || typeof body.variant !== "string" || !/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(body.variant) ||
      !Number.isSafeInteger(body.revision) || body.revision < 0 || body.revision > 2147483646) {
    return fail("Check the color, amounts, and rates.", { status: 400 });
  }
  const db = getLaceDb();
  if (!db) return fail("Costs are unavailable.", { status: 503 });
  const { data, error } = await db.rpc("save_variant_costs", {
    p_actor: actor.id, p_variant: body.variant, p_revision: body.revision, p_values: values,
  });
  if (error?.code === "42501") return fail("Only owners can save costs.", { status: 403 });
  if (error?.code === "P0002" || error?.code === "23503") {
    return fail("This color or its costs changed. Reload to review the latest values.", { status: 409 });
  }
  if (error || data !== body.revision + 1) return fail("Couldn’t verify the save. Reload to check your costs.", { status: 503 });
  revalidatePath("/admin/margins");
  return ok({ revision: data });
}
