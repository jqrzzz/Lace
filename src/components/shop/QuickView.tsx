"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { remainingUnits } from "@/lib/storefront-catalog";
import { useCart } from "@/lib/cart";
import type { Product, ProductVariant } from "@/lib/products";
import { cn, formatPrice } from "@/lib/utils";
import ProductPortrait from "./ProductPortrait";
import styles from "./QuickView.module.css";

interface Props {
  product: Product;
  initialColor?: string;
  onAdd: (variant: ProductVariant, quantity: number) => void;
  onDismiss: () => void;
}

export default function QuickView({ product, initialColor, onAdd, onDismiss }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [color, setColor] = useState(initialColor);
  const [requested, setRequested] = useState(1);
  const variant = product.variants.find((v) => v.inStock && v.color === color)
    ?? product.variants.find((v) => v.inStock);
  const inCart = useCart((state) => state.items.find(
    (item) => item.productId === product.id && item.color === variant?.color,
  )?.quantity ?? 0);
  const limit = remainingUnits(variant, inCart);
  const quantity = Math.min(requested, limit);

  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);

  // Close before opening the cart so the browser restores focus to the
  // card trigger, including when the shopper later closes the cart.
  function close() {
    dialog.current?.close();
    onDismiss();
  }

  return createPortal(
    <dialog
      ref={dialog}
      aria-labelledby={title}
      className={styles.dialog}
      onCancel={close}
      onClick={(event) => { if (event.target === event.currentTarget) close(); }}
    >
      <button
        type="button"
        aria-label="Close quick view"
        onClick={close}
        className="absolute top-2 right-2 z-10 grid size-11 place-items-center rounded-full bg-ivory/90 text-ink backdrop-blur-md hover:bg-cream"
      >
        <X size={21} strokeWidth={1.5} aria-hidden="true" />
      </button>
      <div className={styles.spread}>
        <ProductPortrait
          slug={product.slug}
          gradient={product.placeholder.gradient}
          className={styles.portrait}
        />
        <div className={styles.details}>
          <p className="studio-kicker mr-8">
            {product.collection === "Limited" ? "Limited edition" : product.collection}
            {variant && product.preOrder && " · Pre-order"}
          </p>
          <div className="mt-3 flex items-baseline justify-between gap-3">
            <h2 id={title} className="text-4xl sm:text-5xl leading-none tracking-tight">
              {product.name}
            </h2>
            <span className="text-lg">{formatPrice(product.price)}</span>
          </div>
          <p className="mt-2 text-burgundy font-heading text-xl italic">{product.tagline}</p>
          <p className="mt-4 hidden text-sm leading-relaxed text-warm-gray sm:block">{product.description}</p>

          {product.variants.length > 0 && (
            <fieldset className="mt-5">
              <legend className="mb-2 text-[13px] font-medium">Color</legend>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((option) => (
                  <button
                    key={option.color}
                    type="button"
                    disabled={!option.inStock}
                    aria-pressed={variant?.color === option.color}
                    onClick={() => setColor(option.color)}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-1.5 border px-2 text-xs sm:gap-2 sm:px-2.5 disabled:cursor-not-allowed disabled:opacity-60",
                      variant?.color === option.color
                        ? "border-burgundy bg-blush/20 text-burgundy font-medium"
                        : "border-border enabled:hover:border-rose-gold",
                    )}
                  >
                    <span className="size-4 sm:size-5 rounded-full border border-black/20" style={{ background: option.colorHex }} />
                    {option.color}{!option.inStock && " (sold out)"}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            {quantity > 0 && (
              <div role="group" aria-label="Quantity" className="inline-flex items-center border border-border">
                <button type="button" aria-label="Decrease quantity" className={styles.step} disabled={quantity <= 1} onClick={() => setRequested(quantity - 1)}>
                  <Minus size={15} />
                </button>
                <output className="w-6 text-center text-sm tabular-nums">{quantity}</output>
                <button type="button" aria-label="Increase quantity" className={styles.step} disabled={quantity >= limit} onClick={() => setRequested(quantity + 1)}>
                  <Plus size={15} />
                </button>
              </div>
            )}
            <button
              type="button"
              className={styles.add}
              disabled={!variant}
              onClick={() => {
                if (!variant) return;
                close();
                if (quantity > 0) onAdd(variant, quantity);
                else useCart.getState().openCart();
              }}
            >
              <ShoppingBag size={17} strokeWidth={1.5} aria-hidden="true" />
              {!variant ? "Sold out" : quantity === 0 ? "View cart" :
                `${product.preOrder ? "Pre-order" : "Add to cart"} · ${formatPrice(product.price * quantity)}`}
            </button>
          </div>
          {variant && limit === 0 && (
            <p role="status" className="mt-3 text-xs text-warm-gray">
              You already have the maximum available in {variant.color}.
            </p>
          )}
          <Link
            href={variant
              ? { pathname: `/product/${product.slug}`, query: { color: variant.color } }
              : `/product/${product.slug}`}
            onNavigate={close}
            className="mt-3 inline-flex items-center gap-2 min-h-11 text-sm text-burgundy hover:underline underline-offset-4"
          >
            View full details <ArrowRight size={17} strokeWidth={1.5} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
