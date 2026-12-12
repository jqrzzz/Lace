import { describe, expect, it } from "vitest";
import { featuredProducts, remainingUnits, unitLimit } from "./storefront-catalog";
import { PRODUCTS } from "./products";

const ivory = { color: "Ivory", colorHex: "#FFFAF0", inStock: true };

describe("Card and quick view inventory", () => {
  it("disallows missing and sold-out variants", () => {
    expect(remainingUnits(undefined, 0)).toBe(0);
    expect(remainingUnits({ ...ivory, inStock: false }, 0)).toBe(0);
  });

  it("accounts for units already in the cart, including after stock changes", () => {
    expect(remainingUnits({ ...ivory, stock: 5 }, 3)).toBe(2);
    expect(remainingUnits({ ...ivory, stock: 2 }, 3)).toBe(0);
  });

  it("keeps each color within the checkout cap, even for the demo catalog", () => {
    expect(remainingUnits({ ...ivory, stock: 90 }, 19)).toBe(1);
    expect(remainingUnits(ivory, 20)).toBe(0);
    expect(remainingUnits(ivory, 0)).toBe(20);
  });
});

describe("storefront merchandising", () => {
  it("prioritizes flagged styles, then fills the remaining spaces in catalog order", () => {
    const products = PRODUCTS.map((p, i) => ({ ...p, featured: i === 4 || i === 2 }));
    expect(featuredProducts(products)).toEqual([products[2], products[4], products[0]]);
    expect(products[0].featured).toBe(false);
  });

  it("skips unavailable featured products and does not duplicate a small catalog", () => {
    const sold = { ...PRODUCTS[1], featured: true, variants: [{ ...ivory, stock: 0 }] };
    expect(featuredProducts([sold, PRODUCTS[0]])).toEqual([PRODUCTS[0]]);
    expect(featuredProducts([])).toEqual([]);
    expect(unitLimit(-1)).toBe(0);
    expect(unitLimit(2.5)).toBe(0);
  });
});
