"use client";

import { useState } from "react";
import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import { CartItems } from "@/components/layout/CartDrawer";
import { deliveryCents, FREE_SHIPPING_CENTS } from "@/lib/lace/delivery";
import { useCart, GIFT_MESSAGE_MAX } from "@/lib/cart";
import { rememberCheckout } from "@/lib/checkout-cart";
import { track } from "@/lib/analytics";
import { displayPrice } from "@/lib/catalog-i18n";
import { MAX_UNITS_PER_COLOR } from "@/lib/storefront-catalog";

function checkoutErrorEs(status: number, error?: string) {
  if (status === 503) return "El pago no está disponible por el momento. Inténtalo más tarde.";
  if (status === 409) return "El color o la cantidad que elegiste ya no está disponible. Revisa tu carrito.";
  if (status === 400) {
    if (error === "Cart is empty") return "Tu carrito está vacío.";
    if (error === "That's too many items for one cart.") {
      return "Tu carrito tiene demasiados artículos. Quita algunos para continuar.";
    }
    return `Revisa cada color y elige una cantidad de 1 a ${MAX_UNITS_PER_COLOR} velos.`;
  }
  return "No pudimos iniciar el pago. Vuelve a intentarlo.";
}

export default function CartPage() {
  const lang = useLocale();
  const es = lang === "es";
  const cart = useCart();
  const total = cart.totalPrice();
  const itemCount = cart.totalItems();
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");

  const handleCheckout = async () => {
    setCheckoutLoading(true);
    setCheckoutError("");
    track("begin_checkout", { value: total, items: itemCount });
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale: lang,
          items: cart.items.map((i) => ({
            productId: i.productId,
            name: i.name,
            price: i.price,
            color: i.color,
            quantity: i.quantity,
          })),
          isGift: cart.isGift,
          giftMessage: cart.isGift ? cart.giftMessage : "",
        }),
      });
      const data = await res.json();
      if (data.url) {
        rememberCheckout(data.sessionId, cart);
        window.location.assign(data.url);
      } else {
        setCheckoutError(es
          ? checkoutErrorEs(res.status, data.error)
          : data.error || "Something went wrong. Please try again.");
        setCheckoutLoading(false);
      }
    } catch {
      setCheckoutError(es
        ? "No se pudo conectar con el servicio de pago. Vuelve a intentarlo."
        : "Unable to connect to checkout. Please try again.");
      setCheckoutLoading(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <section className="mx-auto max-w-lg px-6 py-24 text-center sm:py-32">
        <h1 className="font-heading text-4xl text-ink sm:text-5xl">
          {es ? "Tu carrito está vacío" : "Your Cart is Empty"}
        </h1>
        <p className="mt-4 mb-8 leading-relaxed text-warm-gray">
          {es
            ? "Por cada velo que eliges, apartamos otro para una hermana que lo necesita."
            : "For each veil you choose, we set aside another for a woman who needs one."}
        </p>
        <Link href="/shop" className="studio-button">{es ? "Ver velos" : "Shop Veils"}</Link>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 text-sm">
          {cart.isGift && <p className="w-full mb-1">{es ? "Tu mensaje de regalo sigue guardado en este navegador." : "Your gift note is still saved in this browser."}</p>}
          <Link className="studio-link" href="/gift">{es ? "Crear una tarjeta" : "Create a keepsake card"}</Link>
          {cart.isGift && <button className="studio-link" onClick={() => cart.setIsGift(false)}>{es ? "Borrar mensaje" : "Remove gift note"}</button>}
        </div>
      </section>
    );
  }

  const subtotalCents = Math.round(total * 100);
  const shipping = deliveryCents(subtotalCents);
  const remaining = displayPrice((FREE_SHIPPING_CENTS - subtotalCents) / 100, lang);
  return (
    <section className="mx-auto max-w-6xl px-5 pt-10 pb-20 text-ink sm:px-8 sm:pt-16">
      <div className="mb-7 flex flex-wrap items-baseline justify-between gap-x-5">
        <h1 className="font-heading text-5xl sm:text-6xl">{es ? "Tu carrito" : "Your Cart"}</h1>
        <Link href="/shop" className="studio-link underline underline-offset-4">
          {es ? "Seguir comprando" : "Continue Shopping"}
        </Link>
      </div>

      <div className="grid gap-10 lg:grid-cols-3 lg:gap-16">
        <div className="min-w-0 border-t border-border lg:col-span-2">
          <h2 className="sr-only">{es ? "Artículos en el carrito" : "Cart items"}</h2>
          <CartItems />

          <div className="border-t border-border pt-6">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={cart.isGift}
                onChange={(e) => cart.setIsGift(e.target.checked)}
                className="mt-0.5 size-5 shrink-0 cursor-pointer accent-[#652536]"
              />
              <span>
                <span className="font-medium">{es ? "Es un regalo" : "This is a gift"}</span>
                <span className="mt-1 block text-sm leading-relaxed text-warm-gray">
                  {es
                    ? "Agrega una nota al pedido e indica la dirección de envío en Estados Unidos al pagar."
                    : "Add a note for the studio to include with your order. Enter the US delivery address at checkout."}
                </span>
              </span>
            </label>
            <Link href="/gift" className="studio-link ml-8 mt-1">{es ? "Diseñar una tarjeta para imprimir" : "Design a printable keepsake card"}</Link>
            {cart.isGift && (
              <div className="mt-5">
                <label htmlFor="gift-message" className="mb-2 block text-sm font-medium">
                  {es ? "Mensaje para el regalo" : "Gift message"}
                </label>
                <textarea
                  id="gift-message"
                  value={cart.giftMessage}
                  onChange={(e) => cart.setGiftMessage(e.target.value)}
                  maxLength={GIFT_MESSAGE_MAX}
                  aria-describedby="gift-length"
                  rows={3}
                  className="w-full resize-y border border-warm-gray/60 bg-ivory px-4 py-3 text-base focus:border-burgundy"
                />
                <p id="gift-length" className="mt-1 text-right text-sm text-warm-gray tabular-nums">
                  {cart.giftMessage.length}/{GIFT_MESSAGE_MAX}
                </p>
              </div>
            )}
          </div>
        </div>

        <section className="border-t border-border pt-6 lg:sticky lg:top-28 lg:self-start">
          <h2 className="mb-5 font-heading text-3xl">{es ? "Resumen del pedido" : "Order Summary"}</h2>
          <dl className="space-y-3 text-sm tabular-nums">
            <div className="flex justify-between gap-3">
              <dt>Subtotal ({itemCount} {es ? "artículo" : "item"}{itemCount === 1 ? "" : "s"})</dt>
              <dd className="whitespace-nowrap">{displayPrice(total, lang)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>{es ? "Envío a EE. UU." : "Shipping"}</dt>
              <dd>{shipping ? displayPrice(shipping / 100, lang) : es ? "Gratis" : "Free"}</dd>
            </div>
            <div className="flex justify-between gap-3 border-t border-border pt-4 text-base font-medium">
              <dt>Total</dt>
              <dd>{displayPrice((subtotalCents + shipping) / 100, lang)}</dd>
            </div>
          </dl>
          {shipping > 0 && (
            <p className="mt-3 text-sm text-warm-gray">
              {es
                ? `Agrega ${remaining} más para que tu envío en Estados Unidos sea gratis.`
                : `Add ${remaining} more for free US shipping.`}
            </p>
          )}
          <p className="my-6 text-sm leading-relaxed text-burgundy">
            {es
              ? `Con tu compra apartaremos ${itemCount === 1 ? "un velo" : itemCount + " velos"} para donar.`
              : `We’ll set aside ${itemCount} veil${itemCount === 1 ? "" : "s"} for giving with this order.`}
          </p>
          <button
            onClick={handleCheckout}
            disabled={checkoutLoading}
            className="studio-button w-full disabled:cursor-not-allowed disabled:opacity-60"
          >
            {checkoutLoading
              ? (es ? "Procesando…" : "Processing…")
              : (es ? "Ir a pagar" : "Proceed to Checkout")}
          </button>
          {checkoutError && (
            <p role="alert" className="mt-3 text-sm text-burgundy">{checkoutError}</p>
          )}
          <p className="mt-3 text-center text-sm text-warm-gray">
            {es ? "Pago seguro con Stripe" : "Secure checkout powered by Stripe"}
          </p>
        </section>
      </div>
    </section>
  );
}
