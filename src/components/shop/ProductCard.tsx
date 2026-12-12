"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import type { Product } from "@/lib/products";
import { useCart } from "@/lib/cart";
import { useToast } from "@/components/ui/Toast";
import { track } from "@/lib/analytics";
import { formatPrice } from "@/lib/utils";
import ProductPortrait from "./ProductPortrait";

export default function ProductCard({
  product,
  color,
}: {
  product: Product;
  color?: string;
}) {
  const addItem = useCart((state) => state.addItem);
  const { toast } = useToast();
  const variant = product.variants.find((v) => v.inStock && (!color || color === v.color));
  const available = product.variants.filter((v) => v.inStock);

  function handleQuickAdd() {
    if (!variant) return;
    addItem({
      productId: product.id,
      name: product.name,
      price: product.price,
      color: variant.color,
      slug: product.slug,
      gradient: product.placeholder.gradient,
    });
    toast(`${product.name} in ${variant.color} added to your bag.`);
    track("add_to_cart", {
      item_id: product.slug,
      item_name: product.name,
      price: product.price,
      color: variant.color,
      quantity: 1,
      source: "quick_add",
    });
  }

  return (
    <article className="group relative">
      <ProductPortrait
        slug={product.slug}
        gradient={product.placeholder.gradient}
        className="aspect-[3/4]"
      />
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
            onClick={handleQuickAdd}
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
