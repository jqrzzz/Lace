// POST /api/admin/orders/[orderNumber]/refund

import type { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { getLaceDb } from "@/lib/db";
import { isRefundAmount, isRefundRequestId, refundOrder } from "@/lib/agent/actions";
import { actorLabel, getAdminActor } from "@/lib/admin-auth";
import { fail, ok } from "@/lib/api";

interface RouteParams {
  params: Promise<{ orderNumber: string }>;
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  const actor = await getAdminActor(req);
  if (!actor) return fail("Not signed in.", { status: 401 });
  if (actor.role !== "owner" || actor.id === "demo") {
    return fail("Refunds need an owner.", { status: 403 });
  }
  const body = await req.json().catch(() => null);
  if (!isRefundRequestId(body?.request_id)) {
    return fail("A valid refund request ID is required.", { status: 400 });
  }
  if (typeof body.reason !== "string" || !body.reason.trim() || body.reason.includes("\0")) {
    return fail("Please add a short reason for the refund.", { status: 400 });
  }
  if ("amount_cents" in body && !isRefundAmount(body.amount_cents)) {
    return fail("Enter a positive refund amount in whole cents.", { status: 400 });
  }
  const { orderNumber } = await params;
  const db = getLaceDb();
  if (!db) return fail("Database is not configured.", { status: 503 });
  const result = await refundOrder(
    db,
    {
      order_number: orderNumber,
      request_id: body.request_id,
      ...("amount_cents" in body ? { amount_cents: body.amount_cents } : {}),
      reason: body.reason.trim(),
    },
    { actorLabel: actorLabel(actor), actorType: "user" },
  );
  if (!result.ok) return fail(result.error ?? "Could not confirm the refund.", { status: 409 });
  for (const path of ["/admin", "/admin/orders", "/admin/books", "/admin/shipping", "/admin/inventory"]) {
    revalidatePath(path);
  }
  revalidatePath(`/admin/orders/${encodeURIComponent(orderNumber)}`);
  return ok({ effects: result.effects });
}
