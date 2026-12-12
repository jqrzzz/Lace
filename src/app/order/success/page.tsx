import Link from "next/link";
import { paidSessionId } from "@/app/api/checkout/stripe";
import ClearPaidCart from "./ClearPaidCart";

export const metadata = {
  title: "Order status",
  robots: { index: false, follow: false },
};

export default async function OrderSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string | string[] }>;
}) {
  const { session_id } = await searchParams;
  const sessionId = await paidSessionId(session_id);
  if (!sessionId) {
    return (
      <section className="mx-auto max-w-lg px-6 py-32 text-center">
        <h1 className="font-heading text-4xl text-charcoal">Payment unconfirmed</h1>
        <p className="mt-6 text-warm-gray leading-relaxed">
          We couldn’t verify a payment. Your cart is unchanged. If you just
          paid, check your email or contact us before trying again.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-4 text-burgundy underline underline-offset-4">
          <Link href="/contact">Contact us</Link>
          <Link href="/cart">Review your cart</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-lg px-6 py-24 text-center text-ink sm:py-32">
      <ClearPaidCart sessionId={sessionId} />
      <p className="studio-kicker justify-center">Your payment is confirmed.</p>
      <h1 className="mt-5 font-heading text-5xl sm:text-6xl">
        Thank You, <em className="text-burgundy">Sister</em>
      </h1>
      <p className="mt-6 leading-relaxed text-warm-gray">
        We’ll prepare your order for delivery. For each veil you ordered,
        we’ll set aside another to share through a sister church.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 border-t border-border pt-8">
        <Link href="/shop" className="studio-button">Continue Shopping</Link>
        <Link href="/mission" className="studio-link underline underline-offset-4">
          Learn About Our Mission
        </Link>
      </div>
    </section>
  );
}
