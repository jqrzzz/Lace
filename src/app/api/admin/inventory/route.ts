import type { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminActor } from "@/lib/admin-auth";
import { fail, ok } from "@/lib/api";
import { getLaceDb } from "@/lib/db";

function uuid(id: unknown) {
  return typeof id === "string" && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id);
}

export async function POST(req: NextRequest) {
  const actor = await getAdminActor(req);
  if (!actor) return fail("Sign in to continue.", { status: 401 });
  if (actor.role !== "owner" || actor.id === "demo") return fail("Only owners can release holds.", { status: 403 });
  const body = await req.json().catch(() => null);
  const matches = body?.matches;
  if (body?.confirmed !== true || !uuid(body.order) || !matches || typeof matches !== "object" ||
      Array.isArray(matches) || Object.entries(matches).some(([id, variant]) => !uuid(id) || !uuid(variant))) {
    return fail("Review the order and confirm the matching colors.", { status: 400 });
  }
  const db = getLaceDb();
  if (!db) return fail("Stock is unavailable.", { status: 503 });
  const { data, error } = await db.rpc("allocate_held_order", {
    p_actor: actor.id, p_order: body.order, p_matches: matches,
  });
  if (error?.code === "42501") return fail("Only owners can release holds.", { status: 403 });
  if (error?.code === "LC409") return fail("Check the selected colors and stock. No units were allocated.", { status: 409 });
  if (error?.code === "P0002") return fail("No active hold found. Reload this page.", { status: 409 });
  if (error || typeof data !== "string") return fail("Couldn’t verify the allocation. Reload to check the order.", { status: 503 });
  for (const path of ["/admin", "/admin/inventory", "/admin/shipping", "/admin/products", "/admin/orders", "/shop", "/"]) revalidatePath(path);
  revalidatePath("/admin/orders/[orderNumber]", "page");
  revalidatePath("/admin/products/[slug]/edit", "page");
  revalidatePath("/product/[slug]", "page");
  return ok({ number: data });
}
