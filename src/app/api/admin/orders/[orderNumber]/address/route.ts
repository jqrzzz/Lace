import type { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminActor } from "@/lib/admin-auth";
import { fail, ok } from "@/lib/api";
import { getLaceDb } from "@/lib/db";

const limits = { name: 100, line1: 120, line2: 120, city: 80, state: 2, zip: 10, country: 2 };
const states = new Set("AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY AS GU MP PR VI AA AE AP".split(" "));

function record(x: unknown): x is Record<string, unknown> {
  return typeof x === "object" && x !== null && !Array.isArray(x);
}

function validText(x: unknown, limit: number): x is string {
  return typeof x === "string" && x.length <= limit && !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(x);
}

function correction(input: unknown) {
  if (!record(input) || Object.keys(input).some(k => !Object.hasOwn(limits, k))) return null;
  const clean: Record<string, string> = {};
  for (const [key, limit] of Object.entries(limits)) {
    const value = key === "line2" ? input[key] ?? "" : input[key];
    if (!validText(value, limit)) return null;
    clean[key] = value.trim();
    if (key !== "line2" && !clean[key]) return null;
  }
  const { name, line1, line2, city, zip } = clean;
  const state = clean.state.toUpperCase();
  if (clean.country.toUpperCase() !== "US" || !states.has(state) || !/^\d{5}(-\d{4})?$/.test(zip)) return null;
  return { name, line1, line2: line2 || null, city, state, zip, country: "US" };
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ orderNumber: string }> }) {
  const actor = await getAdminActor(req);
  if (!actor) return fail("Not signed in.", { status: 401 });
  if (actor.role !== "owner") return fail("Only owners can correct an address.", { status: 403 });
  const db = getLaceDb();
  if (!db) return fail("Database is not configured.", { status: 503 });

  const { orderNumber } = await params;
  const body: unknown = await req.json().catch(() => null);
  if (!/^LL-\d{4}-\d{1,16}$/.test(orderNumber) || !record(body) || body.reviewed !== true ||
      Object.keys(body).some(k => !["address", "previous", "reviewed"].includes(k))) {
    return fail("Review and confirm the correction first.", { status: 400 });
  }
  const { previous } = body;
  if (previous !== null && (!record(previous) || Object.entries(previous).some(([key, value]) =>
    !Object.hasOwn(limits, key) || (value !== null && !validText(value, 512))))) {
    return fail("Refresh this order to verify the original address.", { status: 400 });
  }
  const address = correction(body.address);
  if (!address) return fail("Check the recipient, street, city, two-letter US state and ZIP code.", { status: 400 });

  const { data, error } = await db.rpc("correct_shipping_address", {
    p_actor: actor.id, p_number: orderNumber, p_previous: previous, p_address: address,
  });
  if (error?.code === "42501") return fail("Owner access required.", { status: 403 });
  if (error?.code === "LC409") return fail("Order changed or no longer eligible. Reload and check it again.", { status: 409 });
  if (error?.code === "22023") return fail("Enter a complete, changed US address.", { status: 400 });
  if (error || data !== true) return fail("Couldn’t confirm the correction. Refresh the order before retrying.");

  revalidatePath(`/admin/orders/${orderNumber}`);
  revalidatePath("/admin/shipping");
  return ok({ saved: true });
}
