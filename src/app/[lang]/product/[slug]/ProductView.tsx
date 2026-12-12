"use client";

import { useEffect, useRef, useState } from "react";
import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import { localize } from "@/lib/i18n";
import { FREE_SHIPPING_CENTS, STANDARD_SHIPPING_CENTS } from "@/lib/lace/delivery";
import { colorName, displayPrice, productCopy } from "@/lib/catalog-i18n";
import { Minus, Plus } from "lucide-react";
import { remainingUnits } from "@/lib/storefront-catalog";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/utils";
import ProductCard from "@/components/shop/ProductCard";
import { useToast } from "@/components/ui/Toast";
import { track } from "@/lib/analytics";
import Reviews from "@/components/shop/Reviews";
import type { Product } from "@/lib/products";
import ProductGallery from "@/components/shop/ProductGallery";
import MakingNotes from "@/components/shop/MakingNotes";

interface ProductViewProps {
  product: Product;
  related: Product[];
  color?: string;
}

export default function ProductView({ product, related, color }: ProductViewProps) {
  const lang = useLocale();
  const es = lang === "es";
  const copy = productCopy(product, lang);
  const shipping = displayPrice(STANDARD_SHIPPING_CENTS / 100, lang);
  const freeShipping = displayPrice(FREE_SHIPPING_CENTS / 100, lang);
  const cart = useCart();
  const { toast } = useToast();
  const [selectedColor, setSelectedColor] = useState(() => {
    const requested = product.variants.find((v) => remainingUnits(v, 0) > 0 && v.color === color);
    return requested?.color ?? product.variants.find((v) => remainingUnits(v, 0) > 0)?.color;
  });
  const [requestedQuantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const variant = product.variants.find((v) => remainingUnits(v, 0) > 0 && v.color === selectedColor)
    ?? product.variants.find((v) => remainingUnits(v, 0) > 0);
  const inCart = cart.items.find(item => item.productId === product.id && item.color === variant?.color)?.quantity ?? 0;
  const limit = remainingUnits(variant, inCart);
  const quantity = Math.min(limit, requestedQuantity);
  const addedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    };
  }, []);

  const handleAddToCart = () => {
    if (!variant || added || !quantity) return;
    cart.addItem({
      productId: product.id,
      name: product.name,
      price: product.price,
      color: variant.color,
      slug: product.slug,
      gradient: product.placeholder.gradient,
      stock: variant.stock,
    }, quantity);
    setAdded(true);
    toast(
      es ? `Agregaste ${copy.name} en ${colorName(variant.color, lang)} a tu carrito.` : `${product.name} in ${variant.color} added to your cart.`,
      "success"
    );
    track("add_to_cart", {
      item_id: product.slug,
      item_name: product.name,
      price: product.price,
      color: variant.color,
      quantity,
      source: "product_page",
    });
    if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
    addedTimerRef.current = setTimeout(() => setAdded(false), 2000);
  };

  function chooseColor(value: string) {
    setSelectedColor(value);
    setAdded(false);
    setQuantity(1);
    // The alternate language and a reload should show the same shade.
    const url = new URL(window.location.href);
    url.searchParams.set("color", value);
    window.history.replaceState(null, "", url);
  }

  async function shareProduct() {
    // Share the chosen color without carrying referral or tracking parameters.
    const url = new URL(localize("/product/" + product.slug, lang), window.location.origin);
    if (variant) url.searchParams.set("color", variant.color);
    if (navigator.share) {
      try {
        await navigator.share({ title: copy.name + " — Lace by La Luz", url: url.href });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url.href);
      toast(es ? "Enlace copiado al portapapeles" : "Link copied to clipboard");
    } catch {
      toast(es ? "Copia la dirección del navegador para compartir este velo." : "Copy the address from your browser to share this veil.", "info");
    }
  }

  return (
    <>
      <section className="py-6 lg:py-10">
        <div className="studio-width max-w-7xl text-ink wrap-anywhere">
          <nav aria-label={es ? "Ruta de navegación" : "Breadcrumb"} className="flex flex-wrap items-center gap-2 text-[13px] text-warm-gray mb-6">
            <Link href="/" className="hover:underline">{es ? "Inicio" : "Home"}</Link>
            <span aria-hidden>/</span>
            <Link href="/shop" className="hover:underline">{es ? "Tienda" : "Shop"}</Link>
            <span aria-hidden>/</span>
            <span aria-current="page" className="text-ink">{copy.name}</span>
          </nav>
          <div className="grid gap-7 lg:grid-cols-2 lg:gap-16 xl:gap-20 items-start">
            <figure>
              <ProductGallery
                slug={product.slug}
                color={variant?.color}
                gradient={product.placeholder.gradient}
                className="w-full aspect-[3/4] max-h-[82vh]"
                size="detail"
              />
              <figcaption className="mt-3 text-xs leading-relaxed text-warm-gray">
                {es ? "Ilustración de la caída del velo. Los detalles del encaje y los colores pueden variar."
                  : "Illustration of the drape. Lace details and colors may vary."}
              </figcaption>
            </figure>

            <div className="lg:pt-2">
              <p className="studio-kicker mb-4">
                {[copy.collection, copy.style].filter(Boolean).join(" · ")}
              </p>
              <h1 className="font-heading text-[clamp(3rem,4.8vw,5rem)] tracking-tight leading-none">{copy.name}</h1>
              {copy.tagline && <p className="text-2xl text-burgundy mt-2 italic font-heading">{copy.tagline}</p>}
              <div className="flex gap-x-5 gap-y-1 items-center flex-wrap py-5 mb-5 border-b border-border">
                <p className="text-xl">{displayPrice(product.price, lang)}</p>
                <p className="text-[13px] text-warm-gray">
                  {!variant ? (es ? "Agotado" : "Sold out") : product.preOrder
                    ? (es ? "Enviamos los pedidos en preventa cuando estén listos" : "Pre-orders ship when ready")
                    : (es ? "Disponible" : "In stock")}
                </p>
              </div>
              {copy.description && <p className="text-warm-gray leading-relaxed text-[15px] mb-6">{copy.description}</p>}

              {product.variants.length > 0 && (
                <fieldset className="mb-6">
                  <legend className="text-[13px] font-medium text-ink mb-3">
                    Color
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((v) => (
                      <button
                        type="button"
                        key={v.color}
                        onClick={() => chooseColor(v.color)}
                        disabled={!remainingUnits(v, 0)}
                        aria-pressed={variant?.color === v.color}
                        className={cn(
                          "inline-flex min-h-11 items-center gap-2 border px-3 py-2 text-[13px] transition-colors disabled:opacity-60 disabled:cursor-not-allowed",
                          variant?.color === v.color
                            ? "border-burgundy bg-burgundy/5 text-burgundy"
                            : "border-border enabled:hover:border-rose-gold",
                        )}
                      >
                        <span
                          className="size-5 border border-black/20"
                          style={{ backgroundColor: v.colorHex }}
                        />
                        {colorName(v.color, lang)}{!remainingUnits(v, 0) && (es ? " (agotado)" : " (sold out)")}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              {product.features.some(feature => feature.startsWith("One size")) && (
                <p className="mb-5 text-sm text-warm-gray">
                  {es ? "Talla única con caída amplia" : "One size with a generous drape"}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3">
                {quantity > 0 && (
                  <div role="group" aria-label={es ? "Cantidad" : "Quantity"} className="inline-flex items-center border border-border">
                    <button
                      aria-label={es ? "Disminuir cantidad" : "Decrease quantity"}
                      disabled={quantity === 1}
                      onClick={() => setQuantity(quantity - 1)}
                      className="size-11 grid place-items-center text-warm-gray hover:bg-pearl disabled:opacity-40"
                    >
                      <Minus size={16} strokeWidth={1.5} />
                    </button>
                    <span aria-live="polite" className="w-7 text-center text-sm">{quantity}</span>
                    <button
                      aria-label={es ? "Aumentar cantidad" : "Increase quantity"}
                      disabled={quantity >= limit}
                      onClick={() => setQuantity(quantity + 1)}
                      className="size-11 grid place-items-center text-warm-gray hover:bg-pearl disabled:opacity-40"
                    >
                      <Plus size={16} strokeWidth={1.5} />
                    </button>
                  </div>
                )}
                <button
                  onClick={variant && !quantity ? cart.openCart : handleAddToCart}
                  disabled={!variant || added}
                  className="studio-button flex-[1_1_175px] disabled:opacity-60"
                >
                  {!variant ? (es ? "Agotado" : "Sold out") : added ? (es ? "Agregado al carrito" : "Added to Cart") : !limit ? (es ? "Ver carrito" : "View cart") :
                    `${product.preOrder ? (es ? "Preventa" : "Pre-Order") : (es ? "Agregar al carrito" : "Add to Cart")} · ${displayPrice(product.price * quantity, lang)}`}
                </button>
              </div>
              {variant && limit === 0 && (
                <p role="status" className="text-sm mt-3 text-warm-gray">{es ? `Ya tienes el máximo disponible en ${colorName(variant.color, lang)}.` : `You already have the maximum available in ${variant.color}.`}</p>
              )}
              <div className="my-4 flex flex-wrap gap-x-5 items-center justify-between text-sm text-burgundy">
                <Link href="/mission" className="hover:underline underline-offset-4">
                  {es ? "Por cada velo que compras, destinamos otro para una hermana." : "Each veil you buy gives one to a sister."}
                </Link>
                <button onClick={shareProduct} className="min-h-11 underline underline-offset-4">
                  {es ? "Compartir este velo" : "Share this veil"}
                </button>
              </div>

              <div className="border-t border-border">
                {[
                  { title: es ? "Características" : "Features", items: copy.features },
                  { title: es ? "Cuidados" : "Care Instructions", items: copy.care },
                  {
                    title: es ? "Envío" : "Shipping",
                    items: es ? [
                      "Solo hacemos envíos a direcciones en Estados Unidos.",
                      `El envío estándar cuesta ${shipping} y es gratis en pedidos de ${freeShipping} o más.`,
                      "La entrega tarda de 5 a 7 días hábiles a partir del envío.",
                    ] : [
                      "We ship to U.S. addresses only.",
                      `Standard shipping costs ${shipping} and is free on orders of ${freeShipping} or more.`,
                      "Allow 5–7 business days after dispatch.",
                    ],
                  },
                ].filter(section => section.items.length).map((section) => (
                  <details
                    key={section.title}
                    className="group border-b border-border"
                  >
                    <summary className="py-4 text-sm font-medium text-charcoal cursor-pointer flex items-center justify-between hover:bg-cream/30 transition-colors duration-200">
                      {section.title}
                      <Plus
                        className="w-4 h-4 text-warm-gray group-open:rotate-45 transition-transform duration-300"
                        strokeWidth={1.5}
                      />
                    </summary>
                    <ul className="pb-5 space-y-2 list-disc pl-4 marker:text-rose-gold">
                      {section.items.map((item) => (
                        <li
                          key={item}
                          className="text-sm text-warm-gray leading-relaxed"
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-2 mt-5 text-[13px] text-burgundy underline underline-offset-4">
                <Link href="/returns">{es ? "Devoluciones y cambios" : "Returns and exchanges"}</Link>
                <Link href="/contact">{es ? "Pregunta por este velo" : "Ask about this veil"}</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <MakingNotes product={product} />
      <Reviews productName={copy.name} productSlug={product.slug} />

      {related.length > 0 && (
        <section className="studio-width studio-section border-t border-border mt-6">
          <div className="studio-row">
            <h2>{es ? "Más" : "More"} <em>{es ? "velos" : "veils"}</em></h2>
            <Link className="studio-link underline underline-offset-4" href="/shop">{es ? "Ver todos los velos" : "Shop all veils"}</Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {related.map(p => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </>
  );
}
