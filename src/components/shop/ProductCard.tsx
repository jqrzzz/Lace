"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, ShoppingBag } from "lucide-react";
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
  const variant = product.variants.find((v) => v.inStock && (!color || color === v.color));
  const available = product.variants.filter((v) => v.inStock);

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
    toast(`${product.name} in ${selection.color} added to your bag.`);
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
    <article className="group relative">
      <div className="relative">
        <ProductPortrait
          slug={product.slug}
          gradient={product.placeholder.gradient}
          className="aspect-[3/4]"
        />
        <button
          type="button"
          aria-label={`Quick view ${product.name}`}
          aria-haspopup="dialog"
          className="absolute z-10 right-3 top-3 flex h-11 items-center gap-2 rounded-[3px] bg-[#fffcf7]/90 px-3 text-xs font-medium text-[#58232e] backdrop-blur-md hover:bg-[#fffcf7] focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors"
          onClick={(event) => {
            event.currentTarget.focus();
            setPreview(true);
          }}
        >
          <Eye aria-hidden="true" size={17} strokeWidth={1.5} /> Quick view
        </button>
      </div>
      {preview && (
        <QuickView
          product={product}
          initialColor={variant?.color}
          onAdd={(selection, quantity) => add(selection, quantity, "quick_view")}
          onDismiss={() => setPreview(false)}
        />
      )}
      <div className="mt-4 flex items-start justify-between gap-2">
        <div>
          <p className="text-[10px] tracking-[0.18em] uppercase text-burgundy font-medium">
            {product.collection === "Limited" ? "Limited edition" : product.collection}
            {!variant ? " · Sold out" : product.preOrder ? " · Pre-order" : null}
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-4">
            <h3 className="text-2xl text-ink group-hover:text-burgundy transition-colors">
              <Link href={color ? { pathname: `/product/${product.slug}`, query: { color } } : `/product/${product.slug}`} className="after:absolute after:inset-0">
                {product.name}
              </Link>
            </h3>
            <span className="text-sm text-warm-gray">{formatPrice(product.price)}</span>
          </div>
          <p className="text-[13px] leading-relaxed text-warm-gray mt-1">{product.tagline}</p>
        </div>
        {variant && (
          <button
            type="button"
            onClick={() => add(variant, 1, "quick_add")}
            className="relative size-11 shrink-0 border border-border text-burgundy hover:text-white hover:bg-burgundy transition-colors grid place-items-center"
            aria-label={`Add ${product.name} in ${variant.color} to cart`}
            title={`Add ${variant.color} to cart`}
          >
            <ShoppingBag size={19} strokeWidth={1.5} />
          </button>
        )}
      </div>
      {available.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mt-3">
          {available.map((v) => (
            <span
              key={v.color}
              className="size-4 rounded-full border border-black/20"
              style={{ backgroundColor: v.colorHex }}
            />
          ))}
          <span className="text-xs text-warm-gray">
            {color || `${available.length} color${available.length === 1 ? "" : "s"}`}
          </span>
        </div>
      )}
    </article>
  );
}
