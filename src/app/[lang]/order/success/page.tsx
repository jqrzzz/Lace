import Link from "@/components/StoreLink";
import { getLocale } from "@/lib/i18n";
import { privateMetadata } from "@/lib/seo";
import { paidSessionId } from "@/app/api/checkout/stripe";
import ClearPaidCart from "./ClearPaidCart";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const lang = await getLocale(params);
  return privateMetadata(lang === "es" ? "Estado del pedido" : "Order status");
}

export default async function OrderSuccessPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ session_id?: string | string[] }>;
}) {
  const lang = await getLocale(params);
  const es = lang === "es";
  const { session_id } = await searchParams;
  const sessionId = await paidSessionId(session_id);
  if (!sessionId) {
    return (
      <section className="mx-auto max-w-lg px-6 py-32 text-center">
        <h1 className="font-heading text-4xl text-ink">
          {es ? "Pago sin confirmar" : "Payment unconfirmed"}
        </h1>
        <p className="mt-6 text-warm-gray leading-relaxed">
          {es
            ? "No pudimos verificar tu pago. Tu carrito sigue igual. Si acabas de pagar, revisa tu correo o escríbenos antes de volver a intentarlo."
            : "We couldn’t verify a payment. Your cart is unchanged. If you just paid, check your email or contact us before trying again."}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-4 text-burgundy underline underline-offset-4">
          <Link href="/contact">{es ? "Contáctanos" : "Contact us"}</Link>
          <Link href="/cart">{es ? "Revisar mi carrito" : "Review your cart"}</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-lg px-6 py-24 text-center text-ink sm:py-32">
      <ClearPaidCart sessionId={sessionId} />
      <p className="studio-kicker justify-center">
        {es ? "Tu pago está confirmado." : "Your payment is confirmed."}
      </p>
      <h1 className="mt-5 font-heading text-5xl sm:text-6xl">
        {es ? "Gracias, " : "Thank You, "}
        <em className="text-burgundy">{es ? "hermana" : "Sister"}</em>
      </h1>
      <p className="mt-6 leading-relaxed text-warm-gray">
        {es
          ? "Prepararemos tu pedido para enviártelo. Por cada velo que compraste, apartaremos otro para compartirlo a través de una iglesia hermana."
          : "We’ll prepare your order for delivery. For each veil you ordered, we’ll set aside another to share through a sister church."}
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 border-t border-border pt-8">
        <Link href="/shop" className="studio-button">{es ? "Seguir comprando" : "Continue Shopping"}</Link>
        <Link href="/mission" className="studio-link underline underline-offset-4">
          {es ? "Conoce nuestra misión" : "Learn About Our Mission"}
        </Link>
      </div>
    </section>
  );
}
