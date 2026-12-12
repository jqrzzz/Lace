"use client";

import { useState } from "react";
import Link from "next/link";
import type { Product, ProductVariant } from "@/lib/products";
import { useCart } from "@/lib/cart";
import { useToast } from "@/components/ui/Toast";
import { track } from "@/lib/analytics";
import { formatPrice } from "@/lib/utils";
import ProductPortrait from "./ProductPortrait";
import QuickView from "./QuickView";
import { remainingUnits } from "@/lib/storefront-catalog";

export default function ProductCard({
  product,
  color,
}: {
  product: Product;
  color?: string;
}) {
  const [preview, setPreview] = useState(false);
  const { toast } = useToast();
  const available = product.variants.filter(v => remainingUnits(v, 0) > 0);
  const [chosen, setChosen] = useState<string>();
  const variant = available.find(v => v.color === (chosen ?? color)) ?? available[0];
  const href = variant && (chosen || color)
    ? { pathname: `/product/${product.slug}`, query: { color: variant.color } }
    : `/product/${product.slug}`;

  function add(selection: ProductVariant, quantity: number, source: "quick_add" | "quick_view") {
    const cart = useCart.getState();
    const current = cart.items.find(
      (item) => item.productId === product.id && item.color === selection.color,
    )?.quantity ?? 0;
    if (quantity > remainingUnits(selection, current)) {
      cart.openCart();
      toast(`You already have the maximum available in ${selection.color}.`, "info");
      return;
    }
    cart.addItem({
      productId: product.id,
      name: product.name,
      price: product.price,
      color: selection.color,
      slug: product.slug,
      gradient: product.placeholder.gradient,
      stock: selection.stock,
    }, quantity);
    toast(`${product.name} in ${selection.color} added to your cart.`);
    track("add_to_cart", {
      item_id: product.slug,
      item_name: product.name,
      price: product.price,
      color: selection.color,
      quantity,
      source,
    });
  }

  return (
    <article className="group relative min-w-0 wrap-anywhere">
      <ProductPortrait
        slug={product.slug}
        gradient={product.placeholder.gradient}
        className="aspect-[3/4]"
      />
      <div className="mt-4 flex items-center justify-between gap-x-2 text-[11px] tracking-[0.12em] uppercase text-burgundy">
        <p>{product.collection === "Limited" ? "Limited edition" : product.collection}</p>
        <p>{!variant ? "Sold out" : product.preOrder ? "Pre-order" : product.style}</p>
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-x-3">
        <h3 className="text-[clamp(1.75rem,2.2vw,2.25rem)] leading-tight text-ink group-hover:text-burgundy transition-colors">
          <Link href={href} className="after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:outline-offset-4">
            {product.name}
          </Link>
        </h3>
        <span className="text-sm text-ink">{formatPrice(product.price)}</span>
      </div>
      {variant && (
        <div className="flex flex-wrap items-center gap-x-2 min-h-11">
          <div className="flex flex-wrap -ml-1">
            {available.map(v => (
              <button
                key={v.color}
                type="button"
                title={v.color}
                aria-label={`Choose ${v.color} for ${product.name}`}
                aria-pressed={v.color === variant.color}
                className="relative grid place-items-center h-11 w-8"
                onClick={() => setChosen(v.color)}
              >
                <span className="size-5 border border-black/20 outline-offset-2"
                  style={{ backgroundColor: v.colorHex, outline: v.color === variant.color ? "1px solid var(--color-burgundy)" : undefined }} />
              </button>
            ))}
          </div>
          <span className="text-xs text-warm-gray">{variant.color}</span>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-2 mt-1 border-t border-border">
        <button type="button" aria-label={`Quick view ${product.name}`} aria-haspopup="dialog"
          className="relative text-[13px] min-h-11 text-warm-gray hover:underline underline-offset-4"
          onClick={(event) => {
            event.currentTarget.focus();
            setPreview(true);
          }}>
          Quick view
        </button>
        {variant && (
          <button
            type="button"
            onClick={() => add(variant, 1, "quick_add")}
            className="relative text-[13px] min-h-11 text-burgundy underline underline-offset-4 decoration-burgundy/40 hover:decoration-current"
            aria-label={`Add to cart · ${product.name} in ${variant.color}`}
            title={`Add ${variant.color} to cart`}
          >
            Add to cart
          </button>
        )}
      </div>
      {preview && (
        <QuickView
          product={product}
          initialColor={variant?.color}
          onAdd={(selection, quantity) => add(selection, quantity, "quick_view")}
          onDismiss={() => setPreview(false)}
        />
      )}
    </article>
  );
}
