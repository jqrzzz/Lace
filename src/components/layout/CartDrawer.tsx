"use client";

import { X, Plus, Minus, ShoppingBag, Heart, Lock } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import ProductPortrait from "@/components/shop/ProductPortrait";
import { unitLimit } from "@/lib/storefront-catalog";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/utils";

export default function CartDrawer() {
  const cart = useCart();
  const total = cart.totalPrice();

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
      className="studio-drawer ml-auto mr-0 h-dvh max-h-none w-full max-w-[420px] bg-ivory text-ink shadow-xl backdrop:bg-black/45"
    >
      <div className="h-full flex flex-col min-h-[460px]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-border/60">
          <h2 id="cart-title" className="font-heading text-3xl text-charcoal">Your Cart</h2>
          <button
            onClick={cart.closeCart}
            aria-label="Close cart"
            className="p-2 text-warm-gray hover:text-charcoal hover:bg-pearl/50 transition-all duration-200"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">
          {cart.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-16 h-16 bg-blush/30 flex items-center justify-center mb-5">
                <ShoppingBag className="w-8 h-8 text-rose-gold" strokeWidth={1.5} />
              </div>
              <p className="font-heading text-lg text-charcoal mb-2">
                Your cart is empty
              </p>
              <p className="text-sm text-warm-gray mb-7">
                Beautiful veils are waiting for you
              </p>
              <Link
                href="/shop"
                onClick={cart.closeCart}
                className="btn-luxe px-7 py-3 bg-burgundy text-white text-sm tracking-[0.04em]"
              >
                Shop Veils
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {cart.items.map((item) => (
                <div
                  key={`${item.productId}-${item.color}`}
                  className="flex gap-4 border-b border-border pb-4"
                >
                  <Link
                    href={{ pathname: `/product/${item.slug}`, query: { color: item.color } }}
                    onClick={cart.closeCart}
                    aria-label={`View ${item.name} in ${item.color}`}
                  >
                    <ProductPortrait
                      slug={item.slug}
                      gradient={item.gradient}
                      size="thumbnail"
                      className="w-20 h-28"
                    />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-heading text-xl text-charcoal">
                      {item.name}
                    </h3>
                    <p className="text-xs text-warm-gray mt-0.5">
                      {item.color}
                    </p>
                    <p className="text-sm font-medium text-charcoal mt-1">
                      {formatPrice(item.price)}
                    </p>
                    <div className="flex items-center gap-2 mt-2.5">
                      <button
                        onClick={() =>
                          cart.updateQuantity(item.productId, item.color, item.quantity - 1)
                        }
                        aria-label={`Decrease quantity of ${item.name} in ${item.color}`}
                        className="w-8 h-8 flex items-center justify-center border border-border text-warm-gray hover:border-burgundy hover:text-burgundy transition-colors duration-200"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-sm font-medium w-5 text-center">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() =>
                          cart.updateQuantity(item.productId, item.color, item.quantity + 1)
                        }
                        aria-label={`Increase quantity of ${item.name} in ${item.color}`}
                        disabled={item.quantity >= unitLimit(item.stock)}
                        className="w-8 h-8 flex items-center justify-center border border-border text-warm-gray hover:border-burgundy hover:text-burgundy transition-colors duration-200"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => cart.removeItem(item.productId, item.color)}
                        aria-label={`Remove ${item.name} in ${item.color}`}
                        className="ml-auto text-xs text-warm-gray hover:text-burgundy transition-colors duration-200"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {cart.items.length > 0 && (
          <div className="border-t border-border/60 px-6 py-6 space-y-4">
            {/* Mission note */}
            <div className="bg-cream px-4 py-3 text-center">
              <p className="text-xs text-burgundy font-medium flex items-center justify-center gap-1.5">
                <Heart className="w-3 h-3 fill-burgundy" />
                {cart.totalItems()} veil{cart.totalItems() > 1 ? "s" : ""} will be gifted with this order
              </p>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-warm-gray">Subtotal</span>
              <span className="text-xl font-heading text-charcoal">
                {formatPrice(total)}
              </span>
            </div>

            <Link
              href="/cart"
              onClick={cart.closeCart}
              className="btn-luxe flex items-center justify-center gap-2 w-full py-3.5 bg-burgundy text-white text-sm tracking-[0.06em] text-center"
            >
              <Lock className="w-3.5 h-3.5" strokeWidth={1.5} />
              View Cart & Checkout
            </Link>

            <button
              onClick={cart.closeCart}
              className="block w-full text-center text-sm text-warm-gray hover:text-charcoal transition-colors duration-200"
            >
              Continue Shopping
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}
