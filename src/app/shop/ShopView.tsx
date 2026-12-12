"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { ArrowRight, Heart, ShoppingBag } from "lucide-react";
import Link from "next/link";
import ProductCard from "@/components/shop/ProductCard";
import VelaVeilPicker from "@/components/shop/VelaVeilPicker";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics";
import Reveal from "@/components/ui/Reveal";
import type { Product } from "@/lib/products";

type FilterType = "all" | "collection" | "style" | "color";

interface ColorOption {
  color: string;
  colorHex: string;
}

interface ShopViewProps {
  products: Product[];
  collections: string[];
  styles: string[];
  colors: ColorOption[];
}

export default function ShopView(props: ShopViewProps) {
  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-6 sm:pt-14">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between mb-5 sm:mb-10">
        <div>
          <h1 className="text-5xl sm:text-6xl text-ink">Shop <em className="text-burgundy">Veils</em></h1>
          <p className="hidden sm:block mt-3 text-sm text-warm-gray leading-relaxed">
            For every veil you buy, we gift one to a sister in need.
          </p>
        </div>
        <Link href="/traveler" className="group flex items-center gap-4 bg-cream pr-4 text-burgundy md:shrink-0">
          <Image
            src="/images/traveler/guadalajara.webp"
            alt=""
            width={112}
            height={84}
            className="object-cover h-16 w-16 sm:h-20 sm:w-28"
          />
          <span className="flex-1">
            <span className="block text-[10px] uppercase tracking-[0.2em] mb-1">Preview</span>
            <span className="font-heading text-xl sm:text-2xl">The Traveler Collection</span>
          </span>
          <ArrowRight size={18} strokeWidth={1.5} className="transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
      <Suspense fallback={<ShopContent {...props} params={new URLSearchParams()} />}>
        <ShopFilters {...props} />
      </Suspense>
    </div>
  );
}

// A change to a link such as /shop?collection=Signature must also reset
// the filters when the shopper is already browsing this page.
function ShopFilters(props: ShopViewProps) {
  const params = useSearchParams();
  return <ShopContent key={params.toString()} {...props} params={params} />;
}

function ShopContent({
  products,
  collections,
  styles,
  colors,
  params,
}: ShopViewProps & { params: URLSearchParams }) {
  const [filter, setFilter] = useState(() =>
    initialFilter(params, collections, styles, colors),
  );
  const { type: filterType, value: filterValue } = filter;
  const [sortBy, setSortBy] = useState<string>("featured");

  // Single setter so every filter change is also reported to analytics.
  function applyFilter(type: FilterType, value: string) {
    setFilter({ type, value });
    track("select_filter", { filter_type: type, filter_value: value || "all" });
  }

  const filtered =
    filterType === "all"
      ? products
      : products.filter((p) => {
          if (filterType === "collection") return p.collection === filterValue;
          if (filterType === "style") return p.style === filterValue;
          if (filterType === "color")
            return p.variants.some((v) => v.inStock && v.color === filterValue);
          return true;
        });

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === "price-low") return a.price - b.price;
    if (sortBy === "price-high") return b.price - a.price;
    return 0;
  });

  const options: { type: FilterType; value: string }[] = [
    { type: "all", value: "" },
    ...collections.map((value) => ({ type: "collection" as const, value })),
    ...styles.map((value) => ({ type: "style" as const, value })),
  ];
  const availableProducts = products.filter((p) => p.variants.some((variant) => variant.inStock));

  return (
    <>
      <section className="pb-14" aria-label="Shop catalog">
        <div className="border-y border-border mb-5 sm:mb-7 py-2 sm:py-3">
          <div className="flex items-center justify-between gap-3 lg:gap-5">
            <select
              aria-label="Filter by collection or style"
              value={options.findIndex((o) => o.type === filterType && o.value === filterValue)}
              onChange={(e) => {
                const option = options[Number(e.target.value)];
                if (option) applyFilter(option.type, option.value);
              }}
              className="lg:hidden min-w-0 py-2 text-[13px] text-ink bg-ivory"
            >
              {filterType === "color" && <option value="-1" disabled>By color</option>}
              {options.map(({ type, value }, index) => (
                <option key={type + value} value={index}>{value || "All Veils"}</option>
              ))}
            </select>
            <div className="hidden lg:flex gap-x-5 flex-wrap">
              {options.map(({ type, value }) => {
                const selected = filterType === type && filterValue === value;
                return (
                  <button
                    type="button"
                    key={type + value}
                    onClick={() => applyFilter(type, value)}
                    aria-pressed={selected}
                    className={cn(
                      "whitespace-nowrap py-3 text-[13px] border-b transition-colors",
                      selected ? "border-burgundy text-burgundy font-medium" : "border-transparent text-warm-gray hover:border-border",
                    )}
                  >
                    {value || "All Veils"}
                  </button>
                );
              })}
            </div>
            <select
              aria-label="Sort veils"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="min-w-0 py-2 pr-1 text-[13px] text-ink bg-ivory"
            >
              <option value="featured">Featured</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 sm:pt-3 pb-1">
            <span className="text-[10px] tracking-[0.2em] uppercase text-warm-gray">
              By color
            </span>
            <div className="flex flex-wrap gap-2 max-lg:basis-full max-lg:order-last">
              {colors.map(({ color, colorHex }) => {
                const selected = filterType === "color" && filterValue === color;
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => selected ? applyFilter("all", "") : applyFilter("color", color)}
                    title={color}
                    aria-label={`Filter by ${color}`}
                    aria-pressed={selected}
                    className={cn(
                      "size-7 rounded-full border border-black/20 outline-offset-2",
                      selected ? "outline outline-burgundy" : "hover:outline hover:outline-rose-gold",
                    )}
                    style={{ backgroundColor: colorHex }}
                  />
                );
              })}
            </div>
            <p role="status" className="text-xs text-warm-gray py-1">
              {sorted.length} {sorted.length === 1 ? "veil" : "veils"}
              {filterType === "color" && ` in ${filterValue}`}
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
          {sorted.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              color={filterType === "color" ? filterValue : undefined}
            />
          ))}
        </div>

        {sorted.length === 0 && (
          <div className="text-center py-24 animate-fade-up">
            <div className="w-16 h-16 rounded-full bg-blush/30 flex items-center justify-center mx-auto mb-5">
              <ShoppingBag
                className="w-7 h-7 text-rose-gold"
                strokeWidth={1.5}
              />
            </div>
            <p className="font-heading text-xl text-charcoal mb-2">
              No veils match this filter
            </p>
            <p className="text-sm text-warm-gray mb-6">
              Try a different filter or browse all veils.
            </p>
            <button
              onClick={() => applyFilter("all", "")}
              className="btn-luxe inline-flex items-center gap-2 px-7 py-3 bg-burgundy text-white text-sm tracking-[0.04em] rounded-full"
            >
              View All Veils
            </button>
          </div>
        )}

        {availableProducts.length > 0 && (
          <div className="mt-14">
            <VelaVeilPicker products={availableProducts} />
          </div>
        )}
      </section>

      {/* Mission Band */}
      <section className="relative bg-charcoal py-14 mb-14 overflow-hidden">
        <div className="absolute inset-0 lace-overlay opacity-20" />
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold/30 to-transparent" />

        <Reveal>
          <div className="relative max-w-2xl mx-auto px-4 text-center">
            <Heart
              className="w-5 h-5 text-gold/60 mx-auto mb-3"
              strokeWidth={1.5}
            />
            <h2 className="font-heading text-2xl sm:text-3xl text-white mb-3">
              Buy one. Give one.
            </h2>
            <div className="gold-line mx-auto mb-4 opacity-30" />
            <p className="text-sm text-soft-gray leading-relaxed mb-6">
              With each veil you buy, one is gifted to a sister in need. Beauty
              shared with purpose.
            </p>
            <Link
              href="/mission"
              className="text-sm text-gold hover:text-gold-light transition-colors duration-300"
            >
              Learn more about our mission →
            </Link>
          </div>
        </Reveal>
      </section>
    </>
  );
}

function initialFilter(
  params: URLSearchParams,
  collections: string[],
  styles: string[],
  colors: ColorOption[],
): { type: FilterType; value: string } {
  const collection = params.get("collection");
  if (collection && collections.includes(collection)) {
    return { type: "collection", value: collection };
  }
  const style = params.get("style");
  if (style && styles.includes(style)) {
    return { type: "style", value: style };
  }
  const color = params.get("color");
  if (color && colors.some((c) => c.color === color)) {
    return { type: "color", value: color };
  }
  return { type: "all", value: "" };
}
