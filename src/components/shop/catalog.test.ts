import { describe, expect, it } from "vitest";
import { PRODUCTS } from "@/lib/products";
import { catalogResults, linePrices, searchShade } from "./catalog";

describe("Shareable shop filters", () => {
  it("generates ranges from available styles without counting sold-out shades or missing prices", () => {
    const grace = PRODUCTS[0];
    const catalog = [
      { ...grace, price: 51.25 },
      { ...grace, price: 37, variants: [{ ...grace.variants[0], stock: 0 }] },
      { ...grace, price: 90, variants: [{ ...grace.variants[0], inStock: false }] },
      { ...grace, price: Number.NaN },
      { ...grace, price: 64 },
    ];
    expect(linePrices(catalog, "Signature")).toEqual([51.25, 64]);
    expect(linePrices(catalog, "Limited")).toEqual([]);
  });

  it("accepts new merchant collections and leaves a temporarily empty line empty", () => {
    const item = { ...PRODUCTS[0], collection: "Festival" };
    expect(catalogResults([item], new URLSearchParams("collection=Festival")).results).toEqual([item]);
    expect(catalogResults([item], new URLSearchParams("collection=Limited")).results).toEqual([]);
  });

  it("combines canonical filters with words from either language", () => {
    const query = new URLSearchParams("collection=Signature&color=Ivory&style=Classic+Lace&q=marfil+clasico&sort=price-high");
    const { results } = catalogResults(PRODUCTS, query);
    expect(results.map(p => p.slug)).toEqual(["serena-veil", "grace-veil"]);
    query.set("q", "champaña");
    query.set("color", "Champagne");
    expect(catalogResults(PRODUCTS, query).results.map(p => p.slug)).toEqual(["grace-veil"]);
    expect(searchShade(PRODUCTS[0], "CHAMPANA")).toBe("Champagne");
  });
});
