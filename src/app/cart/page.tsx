"use client";

import { useState } from "react";
import Link from "next/link";
import { CartItems } from "@/components/layout/CartDrawer";
import { deliveryCents, FREE_SHIPPING_CENTS } from "@/lib/lace/delivery";
import { useCart, GIFT_MESSAGE_MAX } from "@/lib/cart";
import { rememberCheckout } from "@/lib/checkout-cart";
import { track } from "@/lib/analytics";
import { formatPrice } from "@/lib/utils";

export default function CartPage() {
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
        setCheckoutError(data.error || "Something went wrong. Please try again.");
        setCheckoutLoading(false);
      }
    } catch {
      setCheckoutError("Unable to connect to checkout. Please try again.");
      setCheckoutLoading(false);
    }
  };

  if (cart.items.length === 0) {
    return (
      <section className="mx-auto max-w-lg px-6 py-24 text-center sm:py-32">
        <h1 className="font-heading text-4xl text-ink sm:text-5xl">Your Cart is Empty</h1>
        <p className="mt-4 mb-8 leading-relaxed text-warm-gray">
          For each veil you choose, we set aside another for a woman who needs one.
        </p>
        <Link href="/shop" className="studio-button">Shop Veils</Link>
      </section>
    );
  }

  const subtotalCents = Math.round(total * 100);
  const shipping = deliveryCents(subtotalCents);
  return (
    <section className="mx-auto max-w-6xl px-5 pt-10 pb-20 text-ink sm:px-8 sm:pt-16">
      <div className="mb-7 flex flex-wrap items-baseline justify-between gap-x-5">
        <h1 className="font-heading text-5xl sm:text-6xl">Your Cart</h1>
        <Link href="/shop" className="studio-link underline underline-offset-4">
          Continue Shopping
        </Link>
      </div>

      <div className="grid gap-10 lg:grid-cols-3 lg:gap-16">
        <div className="min-w-0 border-t border-border lg:col-span-2">
          <h2 className="sr-only">Cart items</h2>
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
                <span className="font-medium">This is a gift</span>
                <span className="mt-1 block text-sm leading-relaxed text-warm-gray">
                  Add a message and we’ll include a handwritten note with your order.
                </span>
              </span>
            </label>
            {cart.isGift && (
              <div className="mt-5">
                <label htmlFor="gift-message" className="mb-2 block text-sm font-medium">
                  Gift message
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
          <h2 className="mb-5 font-heading text-3xl">Order Summary</h2>
          <dl className="space-y-3 text-sm tabular-nums">
            <div className="flex justify-between gap-3">
              <dt>Subtotal ({itemCount} item{itemCount === 1 ? "" : "s"})</dt>
              <dd>{formatPrice(total)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt>Shipping</dt>
              <dd>{shipping ? formatPrice(shipping / 100) : "Free"}</dd>
            </div>
            <div className="flex justify-between gap-3 border-t border-border pt-4 text-base font-medium">
              <dt>Total</dt>
              <dd>{formatPrice((subtotalCents + shipping) / 100)}</dd>
            </div>
          </dl>
          {shipping > 0 && (
            <p className="mt-3 text-sm text-warm-gray">
              Add {formatPrice((FREE_SHIPPING_CENTS - subtotalCents) / 100)} more for free US shipping.
            </p>
          )}
          <p className="my-6 text-sm leading-relaxed text-burgundy">
            We’ll set aside {itemCount} veil{itemCount === 1 ? "" : "s"} for giving with this order.
          </p>
          <button
            onClick={handleCheckout}
            disabled={checkoutLoading}
            className="studio-button w-full disabled:cursor-not-allowed disabled:opacity-60"
          >
            {checkoutLoading ? "Processing…" : "Proceed to Checkout"}
          </button>
          {checkoutError && (
            <p role="alert" className="mt-3 text-sm text-burgundy">{checkoutError}</p>
          )}
          <p className="mt-3 text-center text-sm text-warm-gray">
            Secure checkout powered by Stripe
          </p>
        </section>
      </div>
    </section>
  );
}
