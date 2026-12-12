import type { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminActor } from "@/lib/admin-auth";
import { getLaceDb } from "@/lib/db";
import { fail, ok } from "@/lib/api";
import { parsePurchasingAction } from "@/lib/lace/purchasing";

export async function POST(req: NextRequest) {
  const actor = await getAdminActor(req);
  if (!actor) return fail("Sign in to manage purchasing.", { status: 401 });
  if (actor.role !== "owner" || actor.id === "demo") return fail("Purchasing requires an owner.", { status: 403 });
  const db = getLaceDb();
  if (!db) return fail("Purchasing isn’t connected.", { status: 503 });

  const action = parsePurchasingAction(await req.json().catch(() => null));
  if (typeof action === "string") return fail(action, { status: 400 });
  const { data, error } = await db.rpc("record_purchasing", { p_actor_id: actor.id, p_action: action });
  if (error || typeof data !== "string" || !data) {
    switch (error?.code) {
      case "42501": return fail("Purchasing requires an owner.", { status: 403 });
      case "23505": return fail(action.type === "supplier" ? "There’s already a supplier with that name." : "Check for duplicate SKUs.", { status: 409 });
      case "23503":
      case "P0001": return fail("This order or SKU changed. Reload to check its status.", { status: 409 });
      case "22003": return fail("The new stock would exceed the available range. Check the current count.", { status: 409 });
      default: return fail("Couldn’t verify this change. Reload and check the ledger before trying again.", { status: 503 });
    }
  }
  revalidatePath("/admin/purchasing");
  revalidatePath("/admin");
  if (action.type === "transition" && action.to === "received") {
    for (const path of ["/admin/products", "/admin/inventory", "/admin/margins", "/shop", "/"]) revalidatePath(path);
    revalidatePath("/admin/products/[slug]/edit", "page");
    revalidatePath("/product/[slug]", "page");
  }
  return ok({ id: data });
}
