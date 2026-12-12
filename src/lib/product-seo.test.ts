import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PRODUCTS, type Product } from "./products";
import { productMetadata, productPath, productSchema, shopSchema } from "./product-seo";
import { absoluteUrl, brandName } from "./seo";

const { live, checkout } = vi.hoisted(() => ({ live: vi.fn(), checkout: vi.fn() }));
vi.mock("@/lib/lace/queries", () => ({ getCheckoutCatalog: checkout, isLiveData: live }));

const item: Product = {
  ...PRODUCTS[0],
  price: 49.95,
  variants: [
    { color: "White", colorHex: "#ffffff", stock: 0, inStock: false },
    { color: "Ivory", colorHex: "#fffaef", stock: 5, inStock: true },
  ],
};
const row = {
  slug: item.slug,
  price_cents: 4995,
  product_variants: [
    { variant_name: "Ivory", stock: 5, sku: "INTERNAL-01", price_cents: null },
    { variant_name: "White", stock: 0, sku: "INTERNAL-02", price_cents: 4995 },
  ],
};

beforeEach(() => {
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_live_fixture");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", "fixture");
  live.mockReturnValue(true);
  checkout.mockResolvedValue([row]);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

describe("Public product information", () => {
  it("uses the catalog description and the illustrated design without publishing private fields or sample reviews", async () => {
    const data = await productSchema(item);
    expect(data).toMatchObject({
      "@type": "Product",
      url: absoluteUrl("/product/grace-veil"),
      name: item.name,
      description: item.description,
      color: ["White", "Ivory"],
      image: { url: absoluteUrl("/images/shop/grace-veil.webp"), caption: expect.stringContaining("illustration") },
    });
    expect(JSON.stringify(data)).not.toMatch(/INTERNAL|fixture|aggregateRating|reviews?|inventoryLevel|stock|sku/);
  });

  it("uses one canonical URL for the product, social cards and offer", async () => {
    const meta = productMetadata(item);
    const data = await productSchema(item);
    const url = absoluteUrl("/product/grace-veil");
    expect(meta.alternates?.canonical).toBe(url);
    expect(meta.openGraph).toMatchObject({
      url, title: `${item.name} · ${item.style} | ${brandName}`, images: [{ url: url + "/opengraph-image" }],
    });
    expect(meta.twitter).toMatchObject({ images: [{ url: url + "/opengraph-image" }] });
    expect(data.url).toBe(url);
    expect(data.offers?.url).toBe(url);
  });

  it("keeps the product description concise, even when the original product copy is long", () => {
    const meta = productMetadata(item);
    expect(meta.description).toContain("scalloped edge");
    expect(meta.description!.length).toBeLessThanOrEqual(160);
    expect(productMetadata({ ...item, description: "  " }).description).toBe(item.tagline);
    expect(productMetadata({ ...item, description: "a".repeat(500) }).description!.length).toBeLessThanOrEqual(160);
  });

  it("avoids broken portraits for new styles and encodes slugs as one segment", async () => {
    const custom = { ...item, slug: "new/style?seed", variants: [] };
    expect(productPath(custom)).toBe("/product/new%2Fstyle%3Fseed");
    const data = await productSchema(custom);
    expect(data.image).toBeUndefined();
    expect(data.offers).toBeUndefined();
    expect(checkout).not.toHaveBeenCalled();
  });

  it("links the unfiltered catalog in display order without inventing offers", () => {
    const items = shopSchema([PRODUCTS[2], PRODUCTS[0]]);
    expect(items).toMatchObject({
      "@type": "ItemList", numberOfItems: 2,
      itemListElement: [
        { position: 1, name: "Serena Veil", url: absoluteUrl("/product/serena-veil") },
        { position: 2, name: "Grace Veil", url: absoluteUrl("/product/grace-veil") },
      ],
    });
    expect(shopSchema([]).itemListElement).toEqual([]);
    expect(checkout).not.toHaveBeenCalled();
  });
});

describe("Checkout-backed structured offers", () => {
  it("sends a single style offer only when the live catalog matches, even when the first color is sold out", async () => {
    expect((await productSchema(item)).offers).toMatchObject({
      "@type": "Offer", price: "49.95", priceCurrency: "USD",
      url: absoluteUrl("/product/grace-veil"),
      availability: "https://schema.org/PreOrder",
    });
    expect(checkout).toHaveBeenCalledWith([item.slug]);
    expect((await productSchema({ ...item, preOrder: false })).offers?.availability).toBe("https://schema.org/InStock");
  });

  it("represents sold-out colors accurately even on a pre-order style", async () => {
    checkout.mockResolvedValue([{ ...row, product_variants: row.product_variants.map(v => ({ ...v, stock: 0 })) }]);
    const sold = { ...item, variants: item.variants.map(v => ({ ...v, stock: 0, inStock: false })) };
    expect((await productSchema(sold)).offers?.availability).toBe("https://schema.org/OutOfStock");
  });

  it("omits offers for demo data, Stripe test mode and missing checkout configuration", async () => {
    live.mockReturnValueOnce(false);
    expect((await productSchema(item)).offers).toBeUndefined();
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_fixture");
    expect((await productSchema(item)).offers).toBeUndefined();
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_live_fixture");
    vi.stubEnv("STRIPE_WEBHOOK_SECRET", "");
    expect((await productSchema(item)).offers).toBeUndefined();
    expect(checkout).not.toHaveBeenCalled();
  });

  it("leaves the product readable when checkout records are unavailable or inconsistent", async () => {
    checkout.mockRejectedValueOnce(Error("offline")).mockResolvedValueOnce(null)
      .mockResolvedValueOnce([{ ...row, price_cents: 5000 }])
      .mockResolvedValueOnce([{ ...row, product_variants: row.product_variants.slice(1) }]);
    for (let i = 0; i < 4; i++) {
      const data = await productSchema(item);
      expect(data.name).toBe(item.name);
      expect(data.offers).toBeUndefined();
    }
  });

  it.each([{ price_cents: 1000 }, { sku: "" }, { stock: 0 }, { stock: -1 }, { stock: 5.1 }])(
    "suppresses unsafe claims for a changed or invalid variant %o", async changes => {
      checkout.mockResolvedValue([{
        ...row, product_variants: [{ ...row.product_variants[0], ...changes }, row.product_variants[1]],
      }]);
      expect((await productSchema(item)).offers).toBeUndefined();
    },
  );
});

describe("Localized product metadata", () => {
  it("uses Spanish names, descriptions and language URLs without translating inventory keys", async () => {
    const url = absoluteUrl("/es/product/grace-veil");
    const meta = productMetadata(item, "es");
    expect(meta.alternates).toMatchObject({
      canonical: url, languages: { es: url, en: absoluteUrl("/product/grace-veil") },
    });
    expect(meta.openGraph).toMatchObject({
      title: "Velo Grace · Encaje clásico | " + brandName, url, locale: "es_MX",
      images: [{ url: url + "/opengraph-image" }],
    });
    expect(meta.description).toContain("borde festoneado");
    expect(meta.description!.length).toBeLessThanOrEqual(160);
    const data = await productSchema(item, "es");
    expect(data).toMatchObject({
      name: "Velo Grace", category: "De autor", color: ["Blanco", "Marfil"], url,
      description: expect.stringContaining("borde festoneado"),
      image: { caption: "Ilustración del Velo Grace" },
      offers: { priceCurrency: "USD", price: "49.95", url, seller: { "@id": absoluteUrl("/#organization") } },
    });
    expect(checkout).toHaveBeenCalledWith(["grace-veil"]);
    expect(item.variants.map(v => v.color)).toEqual(["White", "Ivory"]);
  });

  it("links each item to the Spanish product route", () => {
    expect(shopSchema([PRODUCTS[1]], "es")).toMatchObject({
      url: absoluteUrl("/es/shop"),
      itemListElement: [{ name: "Velo Rosa", url: absoluteUrl("/es/product/rosa-veil") }],
    });
  });
});
