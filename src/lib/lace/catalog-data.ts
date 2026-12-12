// Private admin projection. Never fall back to sample data on a live read error.
import { getLaceDb } from "@/lib/db";
import { PRODUCTS } from "@/lib/products";

export interface CatalogVariant {
  id: string;
  sku: string;
  variant_name: string;
  stock: number;
  low_stock_alert: number;
  price_cents: number | null;
  sort: number;
  updated_at: string;
}

export interface CatalogProduct {
  id: string;
  slug: string;
  name: string;
  subtitle: string | null;
  description: string | null;
  category: string;
  price_cents: number;
  compare_at_cents: number | null;
  active: boolean;
  featured: boolean;
  sort: number;
  accent_gradient: string | null;
  hero_copy: string | null;
  updated_at: string;
  metadata: {
    style?: string;
    preOrder?: boolean;
    features?: string[];
    care?: string[];
  };
  product_variants: CatalogVariant[];
}

export const productColumns = `
  id, slug, name, subtitle, description, category, price_cents, compare_at_cents,
  active, featured, sort, accent_gradient, hero_copy, metadata, updated_at,
  product_variants (id, sku, variant_name, stock, low_stock_alert, price_cents, sort, updated_at)
`;

// These counts are purely illustrative. The SQL seed uses a nominal 999 for
// pre-orders, so showing that as a real inventory count would be misleading.
function samples(): CatalogProduct[] {
  const counts = [18, 2, 7, 0, 12, 4, 1, 5, 26, 0, 6, 3, 13, 9, 8];
  let i = 0;
  return PRODUCTS.map((p, index) => ({
    id: p.id, slug: p.slug, name: p.name, subtitle: p.tagline,
    description: p.description, category: p.collection.toLowerCase(),
    price_cents: Math.round(p.price * 100), compare_at_cents: null,
    active: true, featured: index === 0 || index === 4, sort: (index + 1) * 10,
    accent_gradient: p.placeholder.gradient, hero_copy: p.tagline, updated_at: "",
    metadata: { style: p.style, preOrder: p.preOrder, features: p.features, care: p.care },
    product_variants: p.variants.map((v, sort) => ({
      id: `${p.id}-${sort}`, sku: `SAMPLE-${p.slug.split("-")[0].toUpperCase()}-${sort + 1}`,
      variant_name: v.color, stock: counts[i++] ?? 0, low_stock_alert: 3,
      price_cents: null, updated_at: "", sort,
    })),
  }));
}

export async function readCatalog(slug?: string) {
  const db = getLaceDb();
  if (!db) return { demo: true, products: samples().filter((p) => !slug || p.slug === slug) };

  let query = db.from("products").select(productColumns, { count: "exact" }).order("sort");
  if (slug) query = query.eq("slug", slug);
  const { data, error, count } = await query;
  if (error || !data || count !== data.length) throw new Error("The full live catalog could not be loaded.");

  const products = data as CatalogProduct[];
  for (const product of products) {
    product.product_variants.sort((a, b) => a.sort - b.sort || a.sku.localeCompare(b.sku));
  }
  return { demo: false, products };
}
