import { describe, expect, it } from "vitest";
import { localize, unprefix } from "./i18n";
import { pageMetadata } from "./seo";

describe("storefront links", () => {
  it.each(["/", "/shop", "/product/rosa-veil?color=Dusty+Rose", "/faq#care", "/?notice=admin-access-needed", "/shopper", "/espresso"])("round-trips %s", path => {
    const target = localize(path, "es");
    expect(target).toBe(path === "/" ? "/es" : path.startsWith("/?") ? "/es" + path.slice(1) : "/es" + path);
    expect(unprefix(target)).toBe(path);
    expect(localize(target, "es")).toBe(target);
    expect(localize(path, "en")).toBe(path);
  });

  it.each(["/admin", "/admin/chat", "/api/checkout", "/brand/coleccion-viajera.pdf", "/images/foo.webp", "#care", "https://example.com/", "//example.com/"])("leaves %s alone", path => {
    expect(localize(path, "es")).toBe(path);
  });

  it("pairs canonical routes and gives Spanish search previews a matching image", () => {
    const meta = pageMetadata("/story", "Nuestra historia", "Tres generaciones.", undefined, "es");
    const url = String(meta.alternates?.canonical);
    expect(new URL(url).pathname).toBe("/es/story");
    expect(meta.openGraph).toMatchObject({ locale: "es_MX", url, images: [{ url: new URL("/es/opengraph-image", url).href }] });
    expect(meta.alternates?.languages).toMatchObject({ es: url, en: new URL("/story", url).href });
  });
});
