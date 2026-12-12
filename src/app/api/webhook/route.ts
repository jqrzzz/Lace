import { NextRequest, NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "../checkout/stripe";
import { revalidatePath } from "next/cache";
import { getLaceDb } from "@/lib/db";
import { handleCheckoutCompleted, isPaidLaceCheckout } from "./checkout";
import { sendEmail } from "@/lib/email";

async function sendConfirmationEmail(
  session: Stripe.Checkout.Session,
  lineItems: Stripe.LineItem[],
  inventoryReview: boolean,
): Promise<void> {
  const email = session.customer_email || session.customer_details?.email;
  if (!email) return;

  const totalVeils = lineItems.reduce((s, li) => s + (li.quantity ?? 1), 0);
  const veilWord = totalVeils === 1 ? "veil" : "veils";
  const confirmation = inventoryReview
    ? "Your payment was received. We need to confirm availability before shipping. Please contact us with any questions."
    : "Your order is confirmed. We’ll prepare it for shipping.";
  const text = [
    "Thank you, Sister.",
    "",
    confirmation,
    `We’ll set aside ${totalVeils} matching ${veilWord} for our giving mission.`,
    "",
    "Visit the Journey page to learn about the communities that receive gifted veils.",
    "",
    "Buy one. Give one. — Lace by La Luz",
  ].join("\n");
  const html = `
    <div style="font-family: Georgia, serif; max-width: 560px; margin: 0 auto; padding: 40px 20px;">
      <h1 style="font-size: 28px; color: #2C2527; margin-bottom: 8px;">Thank You, Sister</h1>
      <p style="color: #8B7A7E; font-size: 15px; line-height: 1.8;">
        ${confirmation} We’ll set aside
        ${totalVeils} matching ${veilWord} for our giving mission.
      </p>
      <hr style="border: none; border-top: 1px solid #E8E0DC; margin: 24px 0;" />
      <p style="color: #8B7A7E; font-size: 13px; line-height: 1.8;">
        Visit the Journey page to learn about the communities that receive gifted veils.
      </p>
      <p style="color: #C9A96E; font-size: 12px; margin-top: 32px; text-align: center;">
        Buy one. Give one. — Lace by La Luz
      </p>
    </div>
  `;
  await sendEmail({
    to: email,
    subject: inventoryReview ? "Thank you, Sister — Payment received" : "Thank you, Sister — Your order is confirmed",
    text,
    html,
  });
}

export async function POST(req: NextRequest) {
  if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET) {
    return NextResponse.json(
      { error: "Stripe not configured" },
      { status: 503 },
    );
  }

  const stripe = getStripe();
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");

  if (!sig) {
    return NextResponse.json({ error: "No signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch {
    // Stripe signature errors may include the complete request body.
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  // Stripe sends refund.created for immediate success and refund.updated
  // when a pending refund settles. Never assume a pending refund moved funds.
  if (event.type === "refund.created" || event.type === "refund.updated") {
    const refund = event.data.object;
    const intent = typeof refund.payment_intent === "string" ? refund.payment_intent : refund.payment_intent?.id;
    if (!intent || refund.status !== "succeeded") return NextResponse.json({ received: true });
    const db = getLaceDb();
    if (!db) return NextResponse.json({ error: "Storage unavailable" }, { status: 503 });
    try {
      const { data, error } = await db.rpc("record_order_refund", {
        p_intent: intent, p_refund: refund.id, p_cents: refund.amount, p_currency: refund.currency,
        p_actor: null, p_reason: refund.reason ?? null,
        p_request_id: refund.metadata?.store === "lace" ? refund.metadata.request_id ?? null : null,
      });
      if (error) throw new Error("Failed to record refund");
      if (!data) {
        // Events can arrive before the paid checkout. Request redelivery
        // only for this shop's payments on a shared Stripe account.
        if (refund.metadata?.store === "lace" || (await stripe.paymentIntents.retrieve(intent)).metadata?.store === "lace") {
          return NextResponse.json({ error: "Order not available yet" }, { status: 503 });
        }
      } else {
        for (const path of ["/admin", "/admin/orders", "/admin/books", "/admin/shipping", "/admin/inventory"]) revalidatePath(path);
        revalidatePath("/admin/orders/[orderNumber]", "page");
      }
      return NextResponse.json({ received: true });
    } catch {
      return NextResponse.json({ error: "Refund reconciliation unavailable" }, { status: 503 });
    }
  }

  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    const session = event.data.object;
    if (!isPaidLaceCheckout(session)) return NextResponse.json({ received: true });
    const db = getLaceDb();
    if (!db) return NextResponse.json({ error: "Storage unavailable" }, { status: 503 });

    try {
      // Checkout creation allows 20 lines. Fetch the complete list even if
      // Stripe sends a smaller page than requested.
      const items: Stripe.LineItem[] = [];
      let cursor: string | undefined;
      do {
        const page = await stripe.checkout.sessions.listLineItems(session.id, {
          expand: ["data.price.product"],
          limit: 100,
          ...(cursor ? { starting_after: cursor } : {}),
        });
        items.push(...page.data);
        if (!page.has_more) break;
        const last = page.data.at(-1)?.id;
        if (!last || last === cursor) throw new Error("Incomplete Stripe line items");
        cursor = last;
      } while (cursor);

      const result = await handleCheckoutCompleted(session, items, db);
      if (!result.duplicate) {
        revalidatePath("/");
        revalidatePath("/shop");
        revalidatePath("/product/[slug]", "page");
        await sendConfirmationEmail(session, items, result.inventory_issues.length > 0);
      }
    } catch (err) {
      console.error("[webhook] checkout processing failed", err instanceof Error ? err.message : "unknown");
      return NextResponse.json({ error: "Checkout processing failed" }, { status: 500 });
    }
  } else if (event.type === "payment_intent.payment_failed") {
    const intent = event.data.object;
    if (intent.metadata?.store !== "lace") return NextResponse.json({ received: true });
    // Record failed charges in audit_log so a missed payment is visible
    // to mom without going to the Stripe dashboard. Best-effort: if the
    // DB isn't configured we silently drop (matches the rest of the
    // webhook's tolerance for zero-config dev).
    const db = getLaceDb();
    if (db) {
      const lastErr = intent.last_payment_error;
      await db.from("audit_log").insert({
        actor_type: "webhook",
        actor_id: "stripe",
        actor_label: "Stripe webhook",
        action: "payment.failed",
        entity_type: "payment_intent",
        entity_id: intent.id,
        metadata: {
          amount_cents: intent.amount,
          currency: intent.currency,
          customer_email:
            typeof intent.receipt_email === "string"
              ? intent.receipt_email
              : null,
          decline_code: lastErr?.decline_code ?? null,
          error_code: lastErr?.code ?? null,
          error_message: lastErr?.message ?? null,
        },
      });
    }
  }

  return NextResponse.json({ received: true });
}
