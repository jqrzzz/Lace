import { colorName, productCopy } from "@/lib/catalog-i18n";
import type { Product } from "@/lib/products";
import { remainingUnits } from "@/lib/storefront-catalog";

export const lines = ["Essentials", "Signature", "Limited"] as const;
export const filters = ["collection", "style", "color"] as const;
export type Filter = typeof filters[number];

export const available = (product: Product) => product.variants.some(v => remainingUnits(v, 0) > 0);

export function linePrices(products: Product[], line: string) {
  return products.filter(p => p.collection === line && available(p) &&
    Number.isFinite(p.price) && p.price >= 0).map(p => p.price);
}

export function catalogOptions(products: Product[]) {
  return {
    collection: [...new Set([...lines, ...products.map(p => p.collection).filter(Boolean)])],
    style: [...new Set(products.map(p => p.style).filter(Boolean))],
    color: [...new Set(products.flatMap(p => p.variants.map(v => v.color)))],
  };
}

function fold(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

// Match both languages so a shared search survives a language change.
function matches(product: Product, words: string[]) {
  if (!words.length) return true;
  const es = productCopy(product, "es");
  const text = fold([
    product.name, product.collection, product.style, product.tagline, product.description, ...product.features,
    es.name, es.collection, es.style, es.tagline, es.description, ...es.features,
    ...product.variants.flatMap(v => [v.color, colorName(v.color, "es")]),
  ].join(" "));
  return words.every(word => text.includes(word));
}

export function searchShade(product: Product, query: string) {
  if (!query) return;
  const text = fold(query);
  return product.variants.find(v => remainingUnits(v, 0) > 0 &&
    [v.color, colorName(v.color, "es")].some(name => fold(name) === text))?.color;
}

// Use the same ordering and valid option checks on the server (structured
// data) and the client (shareable filters and Back navigation).
export function catalogResults(products: Product[], params: Pick<URLSearchParams, "get">) {
  const options = catalogOptions(products);
  const selected = (key: Filter) => {
    const value = params.get(key) ?? "";
    return options[key].includes(value) ? value : "";
  };
  const collection = selected("collection");
  const style = selected("style");
  const color = selected("color");
  const q = (params.get("q") ?? "").slice(0, 100).trim();
  const words = fold(q).split(/\s+/).filter(Boolean);
  const sort = params.get("sort");
  const results = products.filter(p => (!collection || p.collection === collection)
    && (!style || p.style === style)
    && (!color || p.variants.some(v => remainingUnits(v, 0) > 0 && v.color === color))
    && matches(p, words));
  if (sort === "price-low") results.sort((a, b) => a.price - b.price);
  else if (sort === "price-high") results.sort((a, b) => b.price - a.price);
  else results.sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
  return { options, results, selected, collection, style, color, q, sort };
}
