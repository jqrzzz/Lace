"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import { colorName, displayPrice, productCopy } from "@/lib/catalog-i18n";
import { Minus, Plus } from "lucide-react";
import { remainingUnits } from "@/lib/storefront-catalog";
import { useCart } from "@/lib/cart";
import type { Product, ProductVariant } from "@/lib/products";
import { cn } from "@/lib/utils";
import ProductPortrait from "./ProductPortrait";
import FinishStudy from "./FinishStudy";
import styles from "./QuickView.module.css";

interface Props {
  product: Product;
  initialColor?: string;
  onAdd: (variant: ProductVariant, quantity: number) => void;
  onDismiss: () => void;
}

export default function QuickView({ product, initialColor, onAdd, onDismiss }: Props) {
  const lang = useLocale();
  const es = lang === "es";
  const copy = productCopy(product, lang);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [color, setColor] = useState(initialColor);
  const [requested, setRequested] = useState(1);
  const variant = product.variants.find((v) => remainingUnits(v, 0) > 0 && v.color === color)
    ?? product.variants.find((v) => remainingUnits(v, 0) > 0);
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
        aria-label={es ? "Cerrar vista rápida" : "Close quick view"}
        onClick={close}
        className="absolute top-0 right-0 z-10 grid h-11 place-items-center text-sm px-4 bg-ivory text-ink underline underline-offset-4"
      >
        {es ? "Cerrar" : "Close"}
      </button>
      <div className={styles.spread}>
        <ProductPortrait
          slug={product.slug}
          color={variant?.color}
          gradient={product.placeholder.gradient}
          className={styles.portrait}
        />
        <div className={styles.details}>
          <p className="studio-kicker mr-12">
            {!es && product.collection === "Limited" ? "Limited edition" : copy.collection}
            {variant && product.preOrder && (es ? " · Preventa" : " · Pre-order")}
          </p>
          <div className="mt-3 flex items-baseline justify-between gap-3">
            <h2 id={title} className="text-4xl sm:text-5xl leading-none tracking-tight">
              {copy.name}
            </h2>
            <span className="shrink-0 text-base sm:text-lg">{displayPrice(product.price, lang)}</span>
          </div>
          <p className="mt-2 text-burgundy font-heading text-xl italic">{copy.tagline}</p>
          <p className="mt-4 hidden text-sm leading-relaxed text-warm-gray sm:block">{copy.description}</p>

          {product.variants.length > 0 && (
            <fieldset className="mt-5">
              <legend className="mb-2 text-[13px] font-medium">Color</legend>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((option) => (
                  <button
                    key={option.color}
                    type="button"
                    disabled={!remainingUnits(option, 0)}
                    aria-pressed={variant?.color === option.color}
                    onClick={() => { setColor(option.color); setRequested(1); }}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-1.5 border px-2 text-xs sm:gap-2 sm:px-2.5 disabled:cursor-not-allowed disabled:opacity-60",
                      variant?.color === option.color
                        ? "border-burgundy bg-blush/20 text-burgundy font-medium"
                        : "border-border enabled:hover:border-rose-gold",
                    )}
                  >
                    <span className="size-4 sm:size-5 border border-black/20" style={{ background: option.colorHex }} />
                    {colorName(option.color, lang)}{!remainingUnits(option, 0) && (es ? " (agotado)" : " (sold out)")}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <FinishStudy slug={product.slug} color={variant?.color} />

          <div className="mt-5 flex flex-wrap gap-3">
            {quantity > 0 && (
              <div role="group" aria-label={es ? "Cantidad" : "Quantity"} className="inline-flex items-center border border-border">
                <button type="button" aria-label={es ? "Disminuir cantidad" : "Decrease quantity"} className={styles.step} disabled={quantity <= 1} onClick={() => setRequested(quantity - 1)}>
                  <Minus size={15} />
                </button>
                <output className="w-6 text-center text-sm tabular-nums">{quantity}</output>
                <button type="button" aria-label={es ? "Aumentar cantidad" : "Increase quantity"} className={styles.step} disabled={quantity >= limit} onClick={() => setRequested(quantity + 1)}>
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
              {!variant ? (es ? "Agotado" : "Sold out") : quantity === 0 ? (es ? "Ver carrito" : "View cart") :
                `${product.preOrder ? (es ? "Preventa" : "Pre-order") : (es ? "Agregar al carrito" : "Add to cart")} · ${displayPrice(product.price * quantity, lang)}`}
            </button>
          </div>
          {variant && limit === 0 && (
            <p role="status" className="mt-3 text-xs text-warm-gray">
              {es ? `Ya tienes el máximo disponible en ${colorName(variant.color, lang)}.` : `You already have the maximum available in ${variant.color}.`}
            </p>
          )}
          <Link
            href={variant
              ? { pathname: `/product/${product.slug}`, query: { color: variant.color } }
              : `/product/${product.slug}`}
            onNavigate={close}
            className="mt-2 inline-flex items-center min-h-11 text-sm text-burgundy underline underline-offset-4"
          >
            {es ? "Ver todos los detalles" : "View full details"}
          </Link>
          <p className="text-xs leading-relaxed text-warm-gray">{es ? "Imagen ilustrativa. El encaje y los colores pueden variar." : "Illustration only. Lace and colors may vary."}</p>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
