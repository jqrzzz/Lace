import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSearchParams } from "next/navigation";
import { useLocale } from "@/components/LocaleProvider";
import type { Locale } from "@/lib/i18n";
import { PRODUCTS } from "@/lib/products";
import { colorName, productName } from "@/lib/catalog-i18n";
import { productPortraitPath } from "@/lib/veil-images";
import { getProductBySlug, listProducts } from "@/lib/lace/queries";
import { shareImage } from "@/lib/og";
import { absoluteUrl } from "@/lib/seo";
import ShopPage, { generateMetadata } from "./page";
import ProductPage from "../product/[slug]/page";
import ProductImage from "../product/[slug]/opengraph-image";

vi.mock("@/components/LocaleProvider", () => ({ useLocale: vi.fn() }));
vi.mock("next/navigation", async importOriginal => ({
  ...await importOriginal<typeof import("next/navigation")>(),
  useSearchParams: vi.fn(),
}));
vi.mock("@/lib/lace/queries", () => ({
  getProductBySlug: vi.fn(), listProducts: vi.fn(), isLiveData: () => false,
}));
vi.mock("@/lib/og", () => ({
  shareImage: vi.fn(), OG_CONTENT_TYPE: "image/png", OG_SIZE: { width: 1200, height: 630 },
}));

function render(lang: Locale, children: ReactNode) {
  vi.mocked(useLocale).mockReturnValue(lang);
  return renderToStaticMarkup(children);
}

beforeEach(() => {
  vi.mocked(listProducts).mockResolvedValue(PRODUCTS);
  vi.mocked(getProductBySlug).mockResolvedValue(PRODUCTS[0]);
  vi.mocked(useSearchParams).mockReturnValue(new URLSearchParams() as ReturnType<typeof useSearchParams>);
});

describe("Storefront in English and Spanish", () => {
  it("renders translated filter options with canonical values and variant links", async () => {
    const params = Promise.resolve({ lang: "es" });
    vi.mocked(useSearchParams).mockReturnValue(new URLSearchParams("color=Ivory") as ReturnType<typeof useSearchParams>);
    const html = render("es", await ShopPage({ params }));
    expect(html).toContain('value="Classic Lace">Encaje clásico');
    expect(html).toMatch(/value="Ivory"[^>]*>Marfil/);
    expect(html).toContain('href="/es/product/grace-veil?color=Ivory"');
    expect(html).toContain("Vista rápida de Velo Grace");
    expect(html).toContain("Agregar al carrito · Velo Grace en Marfil");
    expect(html).toContain("Guía de velos");
    expect(html).toContain('href="/es/traveler"');
    expect(await generateMetadata({ params })).toMatchObject({ alternates: { canonical: absoluteUrl("/es/shop") } });
  });

  it("uses the same featured order for visible links and the catalog item list", async () => {
    const catalog = [PRODUCTS[0], { ...PRODUCTS[1], featured: true }];
    vi.mocked(listProducts).mockResolvedValueOnce(catalog);
    const shop = await ShopPage({ params: Promise.resolve({ lang: "es" }) });
    const html = render("es", shop);
    expect(html.indexOf('href="/es/product/rosa-veil"')).toBeLessThan(html.indexOf('href="/es/product/grace-veil"'));
    expect(html).toContain('"position":1,"name":"Velo Rosa"');
    expect(catalog[0].slug).toBe("grace-veil");
  });

  it.each(PRODUCTS)("uses the requested shade for each $name illustration and label", async product => {
    for (const variant of product.variants) {
      const query = new URLSearchParams({ color: variant.color });
      vi.mocked(useSearchParams).mockReturnValue(query as ReturnType<typeof useSearchParams>);
      const shop = await ShopPage({ params: Promise.resolve({ lang: "es" }) });
      const html = render("es", shop);
      const path = productPortraitPath(product.slug, variant.color)!;
      expect(html).toContain('src="' + path + '"');
      expect(html).toContain("Agregar al carrito · " + productName(product.name, "es") + " en " + colorName(variant.color, "es"));
    }
  });

  it("presents the requested shade, price, care, local links and disclosures in Spanish", async () => {
    const params = Promise.resolve({ lang: "es", slug: PRODUCTS[0].slug });
    const html = render("es", await ProductPage({ params, searchParams: Promise.resolve({ color: "Pearl White" }) }));
    expect(html).toMatch(/<h1[^>]*>Velo Grace<\/h1>/);
    expect(html).toMatch(/<button[^>]+aria-pressed="true"[^>]*><span[^>]*><\/span>Blanco perla/);
    expect(html).toContain("Preventa · $49 USD");
    expect(html).toContain("Lava a mano con agua fría y jabón suave.");
    expect(html).toContain("Talla única · A los hombros");
    expect(html).toContain("Solo hacemos envíos a direcciones en Estados Unidos.");
    expect(html).toContain('href="/es/contact"');
    expect(html).toContain('href="/es/product/rosa-veil"');
    expect(html).toContain(absoluteUrl("/es/product/grace-veil"));
    await ProductImage({ params });
    expect(shareImage).toHaveBeenCalledWith(expect.objectContaining({
      title: "Velo Grace", caption: "Encaje clásico · Ilustración del diseño",
    }));
  });

  it("keeps the English storefront at its original canonical paths", async () => {
    const params = Promise.resolve({ lang: "en", slug: PRODUCTS[0].slug });
    const shop = render("en", await ShopPage({ params }));
    expect(shop).toContain('href="/product/grace-veil"');
    expect(shop).toContain("Quick view Grace Veil");
    const detail = render("en", await ProductPage({ params, searchParams: Promise.resolve({}) }));
    expect(detail).toContain("Pre-Order · $49");
    expect(detail).toContain("Hand wash cold with gentle soap");
    expect(detail).toContain("One size · Shoulder length");
    expect(detail).toContain('href="/contact"');
    expect(detail).not.toContain('href="/es/');
  });
});

describe("Collection browsing", () => {
  it("advertises the live range, keeps Traveler in preview and renders the selected collection in HTML", async () => {
    const params = Promise.resolve({ lang: "es" });
    const searchParams = Promise.resolve({ collection: "Essentials" });
    vi.mocked(useSearchParams).mockReturnValue(new URLSearchParams(await searchParams) as ReturnType<typeof useSearchParams>);
    const html = render("es", await ShopPage({ params, searchParams }));
    expect(html).toContain('href="/es/shop?collection=Signature"');
    expect(html).toContain("$49–$56 USD");
    expect(html).toContain("Estimado $78 USD");
    expect(html).toContain('href="/es/traveler"');
    expect(html).not.toContain("collection=Traveler");
    expect(html).toContain('"numberOfItems":1');
    expect(html).toContain('href="/es/product/luz-veil"');
    expect(html).not.toContain('href="/es/product/grace-veil"');
  });

  it.each(PRODUCTS)("connects $name to its collection and distinguishes a proposed mark from current materials", async item => {
    const params = Promise.resolve({ lang: "en", slug: item.slug });
    vi.mocked(getProductBySlug).mockResolvedValueOnce(item);
    const html = render("en", await ProductPage({ params, searchParams: Promise.resolve({}) }));
    expect(html).toContain('href="/shop?collection=' + item.collection + '"');
    expect(html).toContain('href="/#signature"');
    expect(html).toContain("19 mm pendant");
    expect(html).toContain("engraved rosette flat against the reinforced edge");
    expect(html).not.toMatch(/reinforced fabric tab|cathedral-length|mantilla-style/i);
    expect(html).toContain("proposed detail isn’t included");
    expect(html).not.toContain("Ask the studio about materials");
  });

  it.each([
    ["grace-veil", "Champagne", "gold", "Oro"],
    ["grace-veil", "Pearl White", "silver", "Plata"],
    ["rosa-veil", "Dusty Rose", "rose", "Oro rosa"],
    ["hermosa-veil", "Blush Floral", "rose", "Oro rosa"],
  ])("shows the proposed pendant for %s in %s", async (slug, color, finish, label) => {
    const product = PRODUCTS.find(item => item.slug === slug)!;
    vi.mocked(getProductBySlug).mockResolvedValueOnce(product);
    const params = Promise.resolve({ lang: "es", slug });
    const html = render("es", await ProductPage({ params, searchParams: Promise.resolve({ color }) }));
    expect(html).toContain('data-finish="' + finish + '"');
    expect(html).toContain("Dije de roseta · " + label);
    expect(html).toContain("El dije no está incluido");
  });

  it("keeps a changed product's material claims with the merchant", async () => {
    const item = { ...PRODUCTS[0], features: ["Custom work"], description: "Updated details" };
    vi.mocked(getProductBySlug).mockResolvedValueOnce(item);
    const params = Promise.resolve({ lang: "en", slug: item.slug });
    const html = render("en", await ProductPage({ params, searchParams: Promise.resolve({}) }));
    expect(html).toContain("Ask the studio about materials");
    expect(html).not.toContain("Finishing this Bali lace");
  });
});
