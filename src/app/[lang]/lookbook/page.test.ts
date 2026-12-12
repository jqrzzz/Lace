import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/components/LocaleProvider";
import { locales, type Locale } from "@/lib/i18n";
import { listProducts } from "@/lib/lace/queries";
import { PRODUCTS } from "@/lib/products";
import Lookbook from "./page";

vi.mock("@/lib/lace/queries", () => ({ listProducts: vi.fn() }));
const rosa = PRODUCTS.find(p => p.slug === "rosa-veil")!;

async function render(lang: Locale, color: string) {
  const children = await Lookbook({ params: Promise.resolve({ lang }),
    searchParams: Promise.resolve({ look: rosa.slug, color }) });
  const provider = { lang, children };
  return renderToStaticMarkup(createElement(LocaleProvider, provider));
}

describe.each(locales)("Lookbook (%s)", lang => {
  it("restores a shade from a shared link and keeps the product link localized", async () => {
    vi.mocked(listProducts).mockResolvedValueOnce(PRODUCTS);
    const html = await render(lang, "Dusty Rose");
    expect(html).toContain("rosa-dusty-rose.webp");
    expect(html).toContain("rosa-detail.webp");
    expect(html).toContain('href="' + (lang === "es" ? "/es" : "") + '/product/rosa-veil?color=Dusty+Rose"');
  });
  it("cannot select unavailable or retired colors", async () => {
    vi.mocked(listProducts).mockResolvedValueOnce([{ ...rosa, variants: rosa.variants.map(v =>
      ({ ...v, stock: v.color === "Blush" ? 1 : 0 })) }]);
    const html = await render(lang, "Dusty Rose");
    expect(html).not.toContain("rosa-dusty-rose.webp");
    expect(html).toContain("color=Blush");
  });
  it("renders the empty state for a catalog without illustrated stock", async () => {
    vi.mocked(listProducts).mockResolvedValueOnce([{ ...rosa, slug: "new-style" }, { ...rosa, variants: [] }]);
    const html = await render(lang, "Blush");
    expect(html).not.toContain('type="range"');
    expect(html).toContain(lang === "es" ? "no hay modelos" : "No illustrated styles");
  });
});
