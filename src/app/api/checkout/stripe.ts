import Stripe from "stripe";

export function getStripe() {
  return new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: "2026-03-25.dahlia",
  });
}

export function sanitizeGiftMessage(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/\s+/g, " ").trim().slice(0, 250);
}

/** Only the verified session id may cross the server/client boundary. */
export async function paidSessionId(value?: string | string[]): Promise<string | null> {
  if (
    !process.env.STRIPE_SECRET_KEY ||
    typeof value !== "string" ||
    !/^cs_(test|live)_[a-zA-Z0-9]{1,240}$/.test(value)
  ) return null;

  try {
    const session = await getStripe().checkout.sessions.retrieve(value);
    if (
      session.id === value &&
      session.mode === "payment" &&
      session.status === "complete" &&
      session.payment_status === "paid" &&
      session.metadata?.store === "lace"
    ) return session.id;
  } catch {
    // A malformed link or a temporary outage must never imply a paid order.
    console.warn("[checkout] Could not verify the returning payment.");
  }
  return null;
}
