"use client";

import { useState } from "react";
import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import { collectionName, colorName, displayPrice, productName, styleName } from "@/lib/catalog-i18n";
import type { Product, ProductVariant } from "@/lib/products";
import { useCart } from "@/lib/cart";
import { useToast } from "@/components/ui/Toast";
import { track } from "@/lib/analytics";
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
  const lang = useLocale();
  const es = lang === "es";
  const name = productName(product.name, lang);
  const [preview, setPreview] = useState(false);
  const { toast } = useToast();
  const available = product.variants.filter(v => remainingUnits(v, 0) > 0);
  const [chosen, setChosen] = useState<string>();
  const variant = available.find(v => v.color === (chosen ?? color)) ?? available[0];
  const shade = variant && colorName(variant.color, lang);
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
      toast(es ? `Ya tienes el máximo disponible en ${colorName(selection.color, lang)}.` : `You already have the maximum available in ${selection.color}.`, "info");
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
    toast(es ? `Agregaste ${name} en ${colorName(selection.color, lang)} a tu carrito.` : `${name} in ${selection.color} added to your cart.`);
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
        color={variant?.color}
        gradient={product.placeholder.gradient}
        className="aspect-[4/5]"
      />
      <div className="mt-5 flex items-center justify-between gap-x-2 text-[11px] tracking-[0.12em] uppercase text-burgundy">
        <p>{!es && product.collection === "Limited" ? "Limited edition" : collectionName(product.collection, lang)}</p>
        <p>{!variant ? (es ? "Agotado" : "Sold out") : product.preOrder ? (es ? "Preventa" : "Pre-order") : styleName(product.style, lang)}</p>
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-x-3">
        <h3 className="text-[clamp(2rem,2.8vw,3.25rem)] font-normal tracking-tight leading-tight text-ink group-hover:text-burgundy transition-colors">
          <Link href={href} className="after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:outline-offset-4">
            {name}
          </Link>
        </h3>
        <span className="shrink-0 text-sm text-ink">{displayPrice(product.price, lang)}</span>
      </div>
      {variant && (
        <div className="flex flex-wrap items-center gap-x-2 min-h-11">
          <div className="flex flex-wrap -ml-1">
            {available.map(v => (
              <button
                key={v.color}
                type="button"
                title={colorName(v.color, lang)}
                aria-label={es ? `Elegir ${colorName(v.color, lang)} para ${name}` : `Choose ${v.color} for ${name}`}
                aria-pressed={v.color === variant.color}
                className="relative grid place-items-center h-11 w-8"
                onClick={() => setChosen(v.color)}
              >
                <span className="size-5 border border-black/20 outline-offset-2"
                  style={{ backgroundColor: v.colorHex, outline: v.color === variant.color ? "1px solid var(--color-burgundy)" : undefined }} />
              </button>
            ))}
          </div>
          <span className="text-xs text-warm-gray">{shade}</span>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-2 mt-1 border-t border-border">
        <button type="button" aria-label={es ? `Vista rápida de ${name}` : `Quick view ${name}`} aria-haspopup="dialog"
          className="relative text-[13px] min-h-11 text-warm-gray hover:underline underline-offset-4"
          onClick={(event) => {
            event.currentTarget.focus();
            setPreview(true);
          }}>
          {es ? "Vista rápida" : "Quick view"}
        </button>
        {variant && (
          <button
            type="button"
            onClick={() => add(variant, 1, "quick_add")}
            className="relative text-[13px] min-h-11 text-burgundy underline underline-offset-4 decoration-burgundy/40 hover:decoration-current"
            aria-label={es ? `Agregar al carrito · ${name} en ${shade}` : `Add to cart · ${name} in ${shade}`}
            title={es ? `Agregar en ${shade} al carrito` : `Add ${shade} to cart`}
          >
            {es ? "Agregar al carrito" : "Add to cart"}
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
