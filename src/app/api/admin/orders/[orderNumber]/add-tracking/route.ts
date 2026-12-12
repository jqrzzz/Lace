// POST /api/admin/orders/[orderNumber]/add-tracking
//
// Attach a tracking number / carrier without changing status.

import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { getLaceDb } from "@/lib/db";
import { shipmentFields } from "@/lib/lace/shipping-batch";
import { addTrackingNumber } from "@/lib/agent/actions";
import { actorLabel, getAdminActor } from "@/lib/admin-auth";
import { fail, ok } from "@/lib/api";

interface RouteParams {
  params: Promise<{ orderNumber: string }>;
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  const actor = await getAdminActor(req);
  if (!actor) return fail("Not signed in.", { status: 401 });
  if (actor.role === "viewer") {
    return fail("Viewers can't take action here.", { status: 403 });
  }
  const { orderNumber } = await params;
  const db = getLaceDb();
  if (!db) return fail("Database is not configured.", { status: 503 });
  const body = shipmentFields(await req.json().catch(() => null));
  if (!body) return fail("Check the tracking number and carrier.", { status: 400 });
  if (!body.tracking_number) {
    return fail("Tracking number is required.", { status: 400 });
  }
  const result = await addTrackingNumber(
    db,
    {
      order_number: orderNumber,
      tracking_number: body.tracking_number,
      carrier: body.carrier,
    },
    { actorLabel: actorLabel(actor), actorType: "user" },
  );
  if (!result.ok) return fail(result.error ?? "Could not add tracking.");
  revalidatePath("/admin/shipping");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${encodeURIComponent(orderNumber)}`);
  return ok({ effects: result.effects });
}
