"use client";

import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import { useEffect, useRef } from "react";
import ProductPortrait from "@/components/shop/ProductPortrait";
import { unitLimit } from "@/lib/storefront-catalog";
import { useCart } from "@/lib/cart";
import { colorName, displayPrice, productName } from "@/lib/catalog-i18n";

export function CartItems({ inDrawer = false }: { inDrawer?: boolean }) {
  const lang = useLocale();
  const es = lang === "es";
  const cart = useCart();
  const onNavigate = inDrawer ? cart.closeCart : undefined;

  return (
    <ul className="divide-y divide-border">
      {cart.items.map((item) => {
        const product = { pathname: `/product/${item.slug}`, query: { color: item.color } };
        const name = productName(item.name, lang);
        const color = colorName(item.color, lang);
        const description = es ? `${name} en color ${color}` : `${name} in ${color}`;
        return (
          <li
            key={`${item.productId}-${item.color}`}
            className="flex gap-4 py-6"
          >
            <Link
              href={product}
              onClick={onNavigate}
              aria-label={es ? `Ver ${description}` : `View ${description}`}
              className="shrink-0 self-start"
            >
              <ProductPortrait
                slug={item.slug}
                color={item.color}
                gradient={item.gradient}
                size="thumbnail"
                className={inDrawer ? "h-28 w-20" : "h-28 w-20 sm:h-40 sm:w-28"}
              />
            </Link>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <h3 className="font-heading text-2xl wrap-anywhere">
                  <Link href={product} onClick={onNavigate} className="hover:text-burgundy">
                    {name}
                  </Link>
                </h3>
                <p className="text-sm font-medium tabular-nums">
                  {displayPrice(item.price * item.quantity, lang)}
                </p>
              </div>
              <p className="mt-1 text-sm wrap-anywhere text-warm-gray">
                {color}
                {item.quantity > 1 && ` · ${displayPrice(item.price, lang)} ${es ? "por velo" : "each"}`}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3">
                <div className="inline-flex items-center border border-border">
                  <button
                    onClick={() => cart.updateQuantity(item.productId, item.color, item.quantity - 1)}
                    aria-label={es ? `Disminuir cantidad de ${description}` : `Decrease quantity of ${description}`}
                    className="size-10 text-lg hover:text-burgundy"
                  >
                    −
                  </button>
                  <span className="min-w-6 text-center text-sm tabular-nums" aria-live="polite">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() => cart.updateQuantity(item.productId, item.color, item.quantity + 1)}
                    aria-label={es ? `Aumentar cantidad de ${description}` : `Increase quantity of ${description}`}
                    disabled={item.quantity >= unitLimit(item.stock)}
                    className="size-10 text-lg hover:text-burgundy disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    +
                  </button>
                </div>
                <button
                  onClick={() => cart.removeItem(item.productId, item.color)}
                  aria-label={es ? `Quitar ${description}` : `Remove ${description}`}
                  className="py-3 text-sm text-warm-gray underline underline-offset-4 hover:text-burgundy"
                >
                  {es ? "Quitar" : "Remove"}
                </button>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function CartDrawer() {
  const lang = useLocale();
  const es = lang === "es";
  const cart = useCart();
  const itemCount = cart.totalItems();
  const drawer = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = drawer.current;
    if (!dialog || !cart.isOpen) return;
    dialog.showModal();
    return () => dialog.close();
  }, [cart.isOpen]);

  return (
    <dialog
      ref={drawer}
      onCancel={cart.closeCart}
      onClick={(event) => {
        if (event.target === event.currentTarget) cart.closeCart();
      }}
      aria-labelledby="cart-title"
      className="studio-drawer mr-0 ml-auto h-dvh max-h-none w-full max-w-[420px] bg-ivory text-ink backdrop:bg-black/45"
    >
      <div className="flex h-full min-h-[490px] flex-col px-5 sm:px-6">
        <div className="flex items-center justify-between border-b border-border py-4">
          <h2 id="cart-title" className="font-heading text-3xl">{es ? "Tu carrito" : "Your Cart"}</h2>
          <button
            onClick={cart.closeCart}
            aria-label={es ? "Cerrar carrito" : "Close cart"}
            className="py-3 text-sm text-warm-gray hover:text-burgundy"
          >
            {es ? "Cerrar" : "Close"}
          </button>
        </div>

        {cart.items.length === 0 ? (
          <div className="my-auto text-center">
            <p className="mb-6 font-heading text-3xl">{es ? "Tu carrito está vacío" : "Your cart is empty"}</p>
            <Link href="/shop" onClick={cart.closeCart} className="studio-button">
              {es ? "Ver velos" : "Shop Veils"}
            </Link>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto overscroll-contain">
              <CartItems inDrawer />
            </div>
            <div className="border-t border-border pt-5 pb-3">
              <div className="flex items-baseline justify-between">
                <span className="font-heading text-2xl">Subtotal</span>
                <span className="font-medium tabular-nums">{displayPrice(cart.totalPrice(), lang)}</span>
              </div>
              <p className="mt-2 mb-5 text-sm text-warm-gray">
                {es
                  ? `Apartaremos ${itemCount === 1 ? "un velo" : itemCount + " velos"} para donar.`
                  : `We’ll set aside ${itemCount} veil${itemCount === 1 ? "" : "s"} for giving.`}
              </p>
              <Link href="/cart" onClick={cart.closeCart} className="studio-button w-full">
                {es ? "Ver carrito y pagar" : "View Cart & Checkout"}
              </Link>
              <button
                onClick={cart.closeCart}
                className="mt-2 w-full py-3 text-center text-sm text-warm-gray hover:text-burgundy"
              >
                {es ? "Seguir comprando" : "Continue Shopping"}
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
