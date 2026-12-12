import { productPortraitPath } from "@/components/shop/ProductPortrait";
import { getCheckoutCatalog, isLiveData } from "@/lib/lace/queries";
import type { Product } from "@/lib/products";
import { absoluteUrl, brandName, pageMetadata } from "@/lib/seo";

export function productPath(product: Product) {
  return "/product/" + encodeURIComponent(product.slug);
}

// Prefer a complete opening sentence or two over a truncated product paragraph.
function summary(product: Product) {
  const copy = (product.description.trim() || product.tagline.trim() ||
    `Explore the ${product.name} and its color options at ${brandName}.`)
    .replace(/\s+/g, " ");
  if (copy.length <= 160) return copy;
  const opening = copy.slice(0, 160);
  const end = opening.lastIndexOf(". ");
  return end >= 65 ? opening.slice(0, end + 1) : opening.slice(0, 159).replace(/\s+\S*$/, "") + "…";
}

export function productMetadata(product: Product) {
  const path = productPath(product);
  const title = [product.name, product.style].filter(Boolean).join(" · ");
  return pageMetadata(path, title, summary(product), path + "/opengraph-image");
}

// The public view has one price for every color. Only advertise an offer
// when live checkout agrees with the displayed price and availability.
// Never publish a Stripe test offer, a variant SKU as the product ID, or
// seeded inventory counts.
async function offerFor(product: Product, url: string) {
  if (!isLiveData() || !/^(?:sk|rk)_live_/.test(process.env.STRIPE_SECRET_KEY ?? "") ||
      !process.env.STRIPE_WEBHOOK_SECRET?.trim() || !product.variants.length) return;
  const catalog = await getCheckoutCatalog([product.slug]).catch(() => null);
  const row = catalog?.find(item => item.slug === product.slug);
  if (!row || !Number.isSafeInteger(row.price_cents) || row.price_cents <= 0 ||
      row.price_cents / 100 !== product.price ||
      row.product_variants?.length !== product.variants.length) return;

  const colors = new Map(row.product_variants.map(v => [v.variant_name, v]));
  if (colors.size !== product.variants.length) return;
  for (const color of product.variants) {
    const variant = colors.get(color.color);
    if (!variant?.sku?.trim() || !Number.isSafeInteger(variant.stock) || variant.stock < 0 ||
        variant.stock !== color.stock || (variant.stock > 0) !== color.inStock ||
        (variant.price_cents !== null && variant.price_cents !== row.price_cents)) return;
  }
  const available = product.variants.some(v => v.inStock);
  const status = !available ? "OutOfStock" : product.preOrder ? "PreOrder" : "InStock";
  return {
    "@type": "Offer",
    url,
    price: product.price.toFixed(2),
    priceCurrency: "USD",
    availability: "https://schema.org/" + status,
    seller: { "@id": absoluteUrl("/#organization") },
  };
}

export async function productSchema(product: Product) {
  const url = absoluteUrl(productPath(product));
  const portrait = productPortraitPath(product.slug);
  const offers = await offerFor(product, url);
  const colors = product.variants.map(v => v.color);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": url + "#product",
    url,
    name: product.name,
    description: product.description.trim() || summary(product),
    brand: { "@type": "Brand", name: brandName },
    ...(product.collection && { category: product.collection }),
    ...(colors.length > 0 && { color: colors }),
    ...(portrait && { image: {
      "@type": "ImageObject",
      url: absoluteUrl(portrait),
      caption: `Concept illustration of the ${product.name}`,
    } }),
    ...(offers && { offers }),
  };
}

export function shopSchema(products: Product[]) {
  const url = absoluteUrl("/shop");
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": url + "#products",
    url,
    name: "Shop veils",
    numberOfItems: products.length,
    itemListElement: products.map((p, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: p.name,
      url: absoluteUrl(productPath(p)),
    })),
  };
}
