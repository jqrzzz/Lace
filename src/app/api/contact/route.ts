import { NextRequest, NextResponse } from "next/server";
import { getLaceDb } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";
import { contactMessage, SUPPORT_EMAIL } from "./message";

export async function POST(req: NextRequest) {
  const contact = contactMessage(await req.json().catch(() => null));
  if (contact.error !== undefined) {
    return NextResponse.json({ error: contact.error }, { status: 400 });
  }

  const limit = checkRateLimit(`contact:${clientIp(req)}`, 10, 10 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Please wait a few minutes before sending another message." },
      { status: 429 },
    );
  }

  const { name, email, subject, message, traveler, churchRequest } = contact;
  let saved = false;
  try {
    const db = getLaceDb();
    if (db) {
      const { error } = await db.from("contact_messages").insert({
        name, email, subject, message,
        ...(churchRequest && {
          tags: ["church-request"],
          metadata: { churchRequest },
        }),
        ...(traveler && {
          tags: ["traveler", traveler.kind],
          metadata: { traveler },
        }),
      });
      saved = !error;
      if (error) console.error("[contact] insert failed:", error.code);

      // A church request or travel contribution grants permission to review and reply only.
      // Keep the existing customer link for general contact requests.
      if (saved && !traveler && !churchRequest) {
        const [firstName, ...rest] = name.split(/\s+/);
        const { error: customerErr } = await db.from("customers").upsert(
          {
            email: email.toLowerCase(),
            first_name: firstName || null,
            last_name: rest.join(" ") || null,
          },
          { onConflict: "email", ignoreDuplicates: true },
        );
        if (customerErr) console.error("[contact] customer upsert failed:", customerErr.code);
      }
    }
  } catch {
    // A database outage should still allow delivery through the support inbox.
    console.error("[contact] database unavailable");
  }

  // Church requests stay inside the private review queue. Do not forward
  // the requester’s contact information or community to the email provider.
  if (churchRequest) {
    return saved ? NextResponse.json({ success: true }) :
      NextResponse.json({ error: "We couldn’t save your request. Please try again later." }, { status: 503 });
  }

  // The shared helper escapes plain text when it builds the HTML alternative.
  const delivery = await sendEmail({
    to: SUPPORT_EMAIL,
    subject: `[Contact] ${subject} — ${name}`,
    replyTo: email,
    text: [
      `From: ${name} <${email}>`,
      `Subject: ${subject}`,
      "",
      message,
    ].join("\n"),
  });

  if (!saved && (delivery.simulated || delivery.error || !delivery.id)) {
    return NextResponse.json(
      { error: `We couldn’t confirm receipt. Please email ${SUPPORT_EMAIL} directly.` },
      { status: 503 },
    );
  }
  return NextResponse.json({ success: true });
}
