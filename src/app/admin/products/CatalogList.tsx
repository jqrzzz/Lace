"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Pencil, Plus, Search } from "lucide-react";
import ProductPortrait from "@/components/shop/ProductPortrait";
import type { CatalogProduct, CatalogVariant } from "@/lib/lace/catalog-data";
import { colorHexFor } from "@/lib/product-colors";
import { cn, formatPrice } from "@/lib/utils";
import { useReceivedUnits } from "../useDemoReceipts";
import { useAdminActor } from "../AdminContext";

const stockLabels = {
  available: "Available",
  low: "Low stock",
  out: "Out of stock",
};
const filters = { all: "All products", ...stockLabels, archived: "Archived" };
type Filter = keyof typeof filters;

function stockState(v: CatalogVariant) {
  if (v.stock === 0) return "out";
  return v.stock <= v.low_stock_alert ? "low" : "available";
}

function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function VariantRow({ variant }: { variant: CatalogVariant }) {
  const status = stockState(variant);
  return (
    <li className="flex items-center justify-between gap-3 py-2 text-sm">
      <div className="flex items-center min-w-0 gap-2.5">
        <span
          className="size-4 shrink-0 rounded-full border border-black/15"
          style={{ backgroundColor: colorHexFor(variant.variant_name) }}
          aria-hidden
        />
        <div className="min-w-0 [overflow-wrap:anywhere] sm:flex sm:flex-wrap sm:items-baseline sm:gap-x-3">
          <span>{variant.variant_name}</span>
          <span className="block font-mono text-xs text-warm-gray">{variant.sku}</span>
          {variant.price_cents !== null && (
            <span className="block text-xs text-amber-900">
              Review price override · {formatPrice(variant.price_cents / 100)}
            </span>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        <span className="sr-only">Quantity</span>
        <strong className="font-semibold tabular-nums">{variant.stock}</strong>
        <span
          title={`Low stock alert at ${variant.low_stock_alert} units`}
          className={cn(
            "rounded-md w-20 sm:w-24 py-1 text-center text-[11px] sm:text-xs font-medium",
            status === "out" && "bg-red-50 text-red-700",
            status === "low" && "bg-amber-50 text-amber-900",
            status === "available" && "bg-emerald-50 text-emerald-800",
          )}
        >
          {stockLabels[status]}
        </span>
      </div>
    </li>
  );
}

export default function CatalogList({ products: initial, demo }: { products: CatalogProduct[]; demo: boolean }) {
  const received = useReceivedUnits(demo);
  const products = demo ? initial.map(p => ({
    ...p, product_variants: p.product_variants.map(v => ({ ...v, stock: v.stock + received(v.sku) })),
  })) : initial;
  const { actor } = useAdminActor();
  const canEdit = !demo && actor?.role === "owner" && actor.id !== "demo";
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const terms = normalize(search).trim().split(/\s+/);

  // Keep the SKU, color and quantity together when a filter narrows a product.
  // Stock filters apply to live colors only. Archived styles have their own view.
  const filterByStock = filter !== "all" && filter !== "archived";
  const matches = products.flatMap((product) => {
    if (filter === "archived" && product.active) return [];
    if (filterByStock && !product.active) return [];
    const fields = [product.name, product.slug, product.category, product.metadata.style].join(" ");
    const match = (text: string) => {
      const haystack = normalize(text);
      return terms.every((term) => haystack.includes(term));
    };
    const variants = product.product_variants.filter((v) =>
      (!filterByStock || stockState(v) === filter)
      && match(`${fields} ${v.sku} ${v.variant_name}`),
    );
    const emptyStyle = !product.product_variants.length && !filterByStock && match(fields);
    if (!variants.length && !emptyStyle) return [];
    return [{ product, variants }];
  });
  const count = matches.reduce((sum, { variants }) => sum + variants.length, 0);
  const active = products.filter((product) => product.active);
  const counts = { all: products.length, archived: products.length - active.length, available: 0, low: 0, out: 0 };
  for (const product of active) {
    for (const v of product.product_variants) counts[stockState(v)]++;
  }

  return (
    <div className="text-ink">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
        <div>
          <h1 className="text-3xl mb-1">Products</h1>
          <p className="text-sm text-warm-gray">
            {demo
              ? "Read-only demo. Stock counts and SKUs are examples."
              : canEdit
                ? "Open a product to update prices and stock by color."
                : "Read-only catalog. Owners can change prices and stock."}
          </p>
        </div>
        {canEdit && (
          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm bg-burgundy text-white rounded-xl hover:bg-burgundy/90"
          >
            <Plus size={16} /> New product
          </Link>
        )}
      </div>

      {!demo && active.some((p) => p.product_variants.some((v) => v.stock === 999)) && (
        <p className="mb-4 text-sm text-amber-900 bg-amber-50 p-3 rounded-lg">
          Verify quantities of 999 before accepting orders. This was the original placeholder for pre-orders.
        </p>
      )}
      <div className="relative mb-4">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-warm-gray" size={17} aria-hidden />
        <input
          type="search"
          aria-label="Search by product, color or SKU"
          placeholder="Search by product, color or SKU"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-white border border-border py-3 pl-11 pr-3 rounded-xl text-sm placeholder:text-warm-gray focus:outline-burgundy"
        />
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter products by stock or archive status">
        {(Object.keys(filters) as Filter[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => setFilter(key)}
            className={cn(
              "inline-flex items-center gap-2 px-3 py-2 text-xs font-medium border rounded-full",
              filter === key ? "bg-burgundy border-burgundy text-white" : "border-border bg-white text-warm-gray hover:border-gold",
            )}
          >
            {filters[key]}
            <span className="tabular-nums">{counts[key]}</span>
            <span className="sr-only">{key === "all" || key === "archived" ? "products" : "active colors"}</span>
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3 my-4 text-xs text-warm-gray">
        <p role="status">
          {matches.length} product{matches.length !== 1 && "s"} · {count} color{count !== 1 && "s"}
          {filterByStock && " in active products"}
        </p>
        {(filter !== "all" || search) && (
          <button type="button" onClick={() => { setSearch(""); setFilter("all"); }} className="text-burgundy underline underline-offset-4 py-1">
            Clear filters
          </button>
        )}
      </div>

      <div className="space-y-4">
        {matches.map(({ product, variants }) => {
          const slug = encodeURIComponent(product.slug);
          const href = `/admin/products/${slug}/edit`;
          return (
            <article key={slug} className="bg-white border border-border-light rounded-2xl p-4 sm:px-6">
              <div className="flex flex-wrap items-center gap-3 border-b border-border-light pb-3">
                <div className="flex flex-1 min-w-[155px] items-center gap-3">
                  <ProductPortrait
                    size="thumbnail"
                    slug={product.slug}
                    gradient={product.accent_gradient ?? ""}
                    className="h-14 w-11 shrink-0 rounded-lg"
                  />
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <h2 className="text-xl leading-tight">
                      <Link href={href} className="hover:text-burgundy hover:underline">{product.name}</Link>
                    </h2>
                    <p className="text-xs text-warm-gray mt-1">
                      <span className="capitalize">{product.category}</span>
                      {product.active && product.featured && " · Featured"}
                      {!product.active ? " · Archived" : product.metadata.preOrder && " · Pre-order"}
                    </p>
                  </div>
                </div>
                <div className="flex gap-4 items-center flex-wrap">
                  <span className="text-sm font-medium tabular-nums">{formatPrice(product.price_cents / 100)}</span>
                  {product.active && (
                    <Link href={`/product/${slug}`} className="text-xs flex items-center gap-1 text-warm-gray hover:underline py-2" aria-label={`View ${product.name} on storefront`}>
                      Store <ArrowUpRight size={14} />
                    </Link>
                  )}
                  <Link href={href} className="flex items-center gap-1.5 text-xs font-medium text-burgundy border border-border rounded-lg px-3 py-2 hover:bg-cream" aria-label={`${canEdit ? "Edit" : "View"} ${product.name}`}>
                    {canEdit && <Pencil size={13} />}
                    {canEdit ? "Edit" : "Details"}
                  </Link>
                </div>
              </div>
              <ul className="divide-y divide-border-light pt-1" aria-label={`${product.name} stock by color`}>
                {variants.map((v) => <VariantRow key={v.id} variant={v} />)}
              </ul>
              {!variants.length && <p className="text-sm text-warm-gray pt-3">No colors configured.</p>}
            </article>
          );
        })}
        {!matches.length && (
          <p className="text-sm text-warm-gray bg-white border border-border rounded-2xl px-5 py-10 text-center">
            {products.length ? "No products match these filters." : "There are no products in this catalog yet."}
          </p>
        )}
      </div>
    </div>
  );
}
