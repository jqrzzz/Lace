"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Heart,
  ShoppingBag,
  Minus,
  Plus,
  Check,
  Share2,
} from "lucide-react";
import { remainingUnits } from "@/lib/storefront-catalog";
import { useCart } from "@/lib/cart";
import { formatPrice, cn } from "@/lib/utils";
import ProductCard from "@/components/shop/ProductCard";
import Reveal from "@/components/ui/Reveal";
import { useToast } from "@/components/ui/Toast";
import { track } from "@/lib/analytics";
import Reviews from "@/components/shop/Reviews";
import {
  getProductReviews,
  reviewAggregate,
  REVIEWS_SOURCE,
} from "@/lib/reviews";
import type { Product } from "@/lib/products";
import ProductPortrait from "@/components/shop/ProductPortrait";

interface ProductViewProps {
  product: Product;
  related: Product[];
}

export default function ProductView(props: ProductViewProps) {
  return (
    <Suspense fallback={<ProductDetail {...props} />}>
      <ProductFromLink {...props} />
    </Suspense>
  );
}

function ProductFromLink(props: ProductViewProps) {
  const color = useSearchParams().get("color");
  return <ProductDetail key={color} {...props} color={color} />;
}

function ProductDetail({ product, related, color }: ProductViewProps & { color?: string | null }) {
  const cart = useCart();
  const { toast } = useToast();
  const [selectedColor, setSelectedColor] = useState(() => {
    const requested = product.variants.find((v) => v.inStock && v.color === color);
    return requested?.color ?? product.variants.find((v) => v.inStock)?.color;
  });
  const [requestedQuantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const variant = product.variants.find((v) => v.inStock && v.color === selectedColor)
    ?? product.variants.find((v) => v.inStock);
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
      `${product.name} in ${variant.color} added to your bag.`,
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

  // Product JSON-LD for rich results. aggregateRating is only emitted when
  // reviews are real (REVIEWS_SOURCE === "live") — we never feed search
  // engines a rating derived from sample data.
  const reviewAgg =
    REVIEWS_SOURCE === "live"
      ? reviewAggregate(getProductReviews(product.slug))
      : null;
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    brand: { "@type": "Brand", name: "Lace by La Luz" },
    sku: product.id,
    category: `Veils > ${product.collection}`,
    material: "Bali lace",
    offers: {
      "@type": "Offer",
      price: product.price.toFixed(2),
      priceCurrency: "USD",
      availability: !variant
        ? "https://schema.org/OutOfStock"
        : product.preOrder
          ? "https://schema.org/PreOrder"
          : "https://schema.org/InStock",
      url: `/product/${product.slug}`,
    },
    ...(reviewAgg && reviewAgg.count > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: reviewAgg.average.toFixed(1),
            reviewCount: reviewAgg.count.toString(),
          },
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd).replace(/</g, "\\u003c") }}
      />
      <section className="py-8 lg:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Breadcrumbs */}
          <div className="flex items-center gap-2 text-[13px] text-warm-gray mb-6">
            <Link
              href="/"
              className="hover:text-charcoal transition-colors duration-200"
            >
              Home
            </Link>
            <span className="text-border">/</span>
            <Link
              href="/shop"
              className="hover:text-charcoal transition-colors duration-200"
            >
              Shop
            </Link>
            <span className="text-border">/</span>
            <span className="text-charcoal">{product.name}</span>
          </div>

          <div className="grid gap-7 lg:grid-cols-2 lg:gap-16 xl:gap-20 items-start">
            <figure>
              <ProductPortrait
                slug={product.slug}
                gradient={product.placeholder.gradient}
                className="w-full aspect-[3/4] max-h-[82vh]"
                size="detail"
              />
              <figcaption className="mt-3 text-xs leading-relaxed text-warm-gray">
                Images and swatches are illustrative. Colors and lace details may vary.
              </figcaption>
            </figure>

            <div className="lg:pt-2">
              <p className="text-[10px] tracking-[0.3em] uppercase text-gold-dark font-medium mb-2">
                {product.collection} Collection
              </p>
              <h1 className="font-heading text-5xl sm:text-6xl text-ink mb-2">
                {product.name}
              </h1>
              <p className="text-xl text-burgundy mb-3 italic font-heading">
                {product.tagline}
              </p>
              <p className="text-lg text-charcoal mb-2">
                {formatPrice(product.price)}
              </p>
              {variant && product.preOrder && (
                <p className="text-[11px] text-burgundy font-medium tracking-wide mb-2">
                  Pre-orders ship when ready
                </p>
              )}
              <div className="border-b border-border my-5" />

              <p className="text-warm-gray leading-[1.8] mb-8">
                {product.description}
              </p>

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
                        onClick={() => { setSelectedColor(v.color); setAdded(false); setQuantity(1); }}
                        disabled={!v.inStock}
                        aria-pressed={variant?.color === v.color}
                        className={cn(
                          "inline-flex min-h-11 items-center gap-2 border px-3 py-2 text-[13px] transition-colors disabled:opacity-60 disabled:cursor-not-allowed",
                          variant?.color === v.color
                            ? "border-burgundy bg-burgundy/5 text-burgundy"
                            : "border-border enabled:hover:border-rose-gold",
                        )}
                      >
                        <span
                          className="size-5 rounded-full border border-black/20"
                          style={{ backgroundColor: v.colorHex }}
                        />
                        {v.color}{!v.inStock && " (sold out)"}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              <p className="mb-5 text-sm text-warm-gray">
                One size with a generous drape
              </p>

              <div className="mb-7 flex flex-wrap items-center gap-2 sm:gap-3">
                {quantity > 0 && (
                  <div className="inline-flex items-center border border-border max-[410px]:order-2">
                    <button
                      aria-label="Decrease quantity"
                      disabled={quantity === 1}
                      onClick={() => setQuantity(quantity - 1)}
                      className="size-11 grid place-items-center text-warm-gray hover:bg-pearl disabled:opacity-40"
                    >
                      <Minus size={16} strokeWidth={1.5} />
                    </button>
                    <span aria-live="polite" className="w-7 text-center text-sm">{quantity}</span>
                    <button
                      aria-label="Increase quantity"
                      disabled={quantity >= limit}
                      onClick={() => setQuantity(quantity + 1)}
                      className="size-11 grid place-items-center text-warm-gray hover:bg-pearl disabled:opacity-40"
                    >
                      <Plus size={16} strokeWidth={1.5} />
                    </button>
                  </div>
                )}
                <button
                  onClick={handleAddToCart}
                  disabled={!quantity || added}
                  className={cn(
                    "flex min-h-12 flex-1 max-[410px]:flex-[1_1_100%] items-center justify-center gap-2 px-3 py-3 text-sm whitespace-nowrap text-white transition-colors",
                    added ? "bg-green-700" : "bg-burgundy hover:bg-burgundy/90",
                    !variant && "opacity-60",
                  )}
                >
                  {!variant ? "Sold out" : added ? (
                    <>
                      <Check size={16} /> Added to Cart
                    </>
                  ) : !limit ? "Maximum in bag" : (
                    <>
                      <ShoppingBag size={16} strokeWidth={1.5} />
                      {product.preOrder ? "Pre-Order" : "Add to Cart"} · {formatPrice(product.price * quantity)}
                    </>
                  )}
                </button>
                <button
                  onClick={async () => {
                    const url = new URL(window.location.href);
                    if (variant) url.searchParams.set("color", variant.color);
                    if (navigator.share) {
                      navigator
                        .share({
                          title: `${product.name} — Lace by La Luz`,
                          url: url.href,
                        })
                        .catch(() => {
                          /* user cancelled share — no action */
                        });
                    } else {
                      try {
                        await navigator.clipboard.writeText(url.href);
                        toast("Link copied to clipboard");
                      } catch {
                        toast("Copy the address from your browser to share this veil.", "info");
                      }
                    }
                  }}
                  className="w-12 h-12 ml-auto order-last border border-border flex items-center justify-center text-warm-gray hover:text-burgundy hover:border-burgundy hover:bg-blush/20 transition-all duration-300"
                  aria-label="Share this veil"
                  title="Share"
                >
                  <Share2 className="w-5 h-5" strokeWidth={1.5} />
                </button>
              </div>

              <Link
                href="/mission"
                className="mb-6 flex items-center gap-2 text-sm text-burgundy hover:underline"
              >
                <Heart size={16} strokeWidth={1.5} className="shrink-0" />
                For every veil purchased, we gift one to a sister.
              </Link>

              <div className="border-t border-border">
                {[
                  { title: "Features", items: product.features },
                  { title: "Care Instructions", items: product.care },
                  {
                    title: "Shipping",
                    items: [
                      "Free U.S. shipping on orders of $75 or more",
                      "Standard U.S. shipping takes 5–7 business days after dispatch",
                      "Arrives in signature Lace by La Luz packaging",
                    ],
                  },
                ].map((section) => (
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
                    <ul className="pb-5 space-y-2">
                      {section.items.map((item) => (
                        <li
                          key={item}
                          className="text-sm text-warm-gray flex items-start gap-2.5 leading-relaxed"
                        >
                          <span className="w-1 h-1 rounded-full bg-gold mt-2 flex-shrink-0" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Reviews */}
      <Reviews productName={product.name} productSlug={product.slug} />

      {/* Related Products */}
      {related.length > 0 && (
        <section className="relative py-24 bg-cream overflow-hidden">
          <div className="absolute inset-0 lace-pattern opacity-15" />
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-border to-transparent" />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <Reveal>
              <div className="text-center mb-12">
                <p className="text-[11px] tracking-[0.35em] uppercase text-gold font-medium mb-3">
                  Complete Your Collection
                </p>
                <h2 className="font-heading text-2xl sm:text-3xl text-charcoal">
                  You May Also Love
                </h2>
                <div className="gold-line mx-auto mt-4 opacity-40" />
              </div>
            </Reveal>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {related.map((p, i) => (
                <Reveal key={p.id} delay={i * 0.1}>
                  <ProductCard product={p} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
