import type { Product, ProductVariant } from "@/lib/products";

export const MAX_UNITS_PER_COLOR = 20;

// This snapshot helps the shopper choose a quantity. Checkout always looks
// up current prices and inventory again, independently of the browser.
export function unitLimit(stock?: number) {
  if (stock === undefined) return MAX_UNITS_PER_COLOR;
  if (!Number.isSafeInteger(stock) || stock < 0) return 0;
  return Math.min(stock, MAX_UNITS_PER_COLOR);
}

export function remainingUnits(variant: ProductVariant | undefined, inCart: number) {
  return variant?.inStock ? Math.max(0, unitLimit(variant.stock) - inCart) : 0;
}

// Within each group the order is the same as the shop. A newly archived or
// sold-out style yields its place to the next available product.
export function featuredProducts(catalog: Product[]) {
  const available = catalog.filter(p => p.variants.some(v => remainingUnits(v, 0) > 0));
  return [...available.filter(p => p.featured), ...available.filter(p => !p.featured)].slice(0, 3);
}
