// POST /api/admin/inbox/[id]/send
// body: { reply }
//
// Only mark the message replied once Resend accepts it. Leave the
// existing draft and status intact if sending is unavailable or uncertain.

import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { getLaceDb } from "@/lib/db";
import { writeAudit } from "@/lib/agent/store";
import { actorLabel, getAdminActor } from "@/lib/admin-auth";
import { sendEmail, wrapReplyHtml } from "@/lib/email";
import { fail, ok } from "@/lib/api";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(req: NextRequest, { params }: RouteParams) {
  const actor = await getAdminActor(req);
  if (!actor) return fail("Not signed in.", { status: 401 });
  if (actor.role === "viewer") {
    return fail("Viewers can't take action here.", { status: 403 });
  }
  const { id } = await params;
  const db = getLaceDb();
  if (!db) return fail("Database is not configured.", { status: 503 });

  const body = (await req.json().catch(() => ({}))) as { reply?: string };
  const reply = (body.reply ?? "").trim();
  if (!reply) {
    return fail("Reply can't be empty.", { status: 400 });
  }

  // Look up sender info before the UPDATE so we have a clean address
  // for Resend and a subject for the email.
  const { data: msg, error: readErr } = await db
    .from("contact_messages")
    .select("id, name, email, subject, tags")
    .eq("id", id)
    .maybeSingle();
  if (readErr || !msg) {
    return fail("Couldn't find that message.");
  }

  const subject = msg.subject ? `Re: ${msg.subject}` : "From Lace by La Luz";
  const sendResult = await sendEmail({
    to: msg.email,
    subject,
    text: reply,
    html: wrapReplyHtml(reply, actor.name),
  });
  if (sendResult.simulated) {
    return fail("Email sending is not configured. Use Save draft to keep your reply.", {
      status: 503,
    });
  }
  if (sendResult.error || typeof sendResult.id !== "string" || !sendResult.id.trim()) {
    return fail("We couldn’t confirm sending. Save your draft and check the email provider before retrying.", {
      status: 502,
    });
  }

  const { data, error } = await db
    .from("contact_messages")
    .update({
      reply_sent: reply,
      reply_draft: null,
      status: "replied",
      replied_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("id, email")
    .maybeSingle();
  if (error || !data) {
    return fail("The email provider accepted your reply, but the inbox couldn’t save it. Check the email provider before resending.");
  }

  await writeAudit({
    actor_type: "user",
    actor_label: actorLabel(actor),
    action: "inbox.replied",
    entity_type: "inbox_message",
    entity_id: id,
    metadata: {
      length: reply.length,
      ...(!msg.tags?.includes("church-request") && !msg.tags?.includes("traveler") && { recipient_email: msg.email }),
      resend_id: sendResult.id,
      simulated: sendResult.simulated,
    },
  });
  revalidatePath(`/admin/inbox/${id}`);
  revalidatePath("/admin/inbox");
  return ok({
    simulated: sendResult.simulated,
    resend_id: sendResult.id,
  });
}
