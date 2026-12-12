import { describe, expect, it } from "vitest";
import { PRODUCTS } from "@/lib/products";
import { questions, suggestVeil } from "./veil-guide";

const answers = [questions[0].options[0], questions[1].options[0], questions[2].options[0]];

describe("Veil guide", () => {
  it("links to an available shade that matches the shade family and lace choices", () => {
    expect(suggestVeil(PRODUCTS, answers)).toMatchObject({
      product: { slug: "grace-veil" }, color: "Pearl White", matchesPalette: true,
    });
  });

  it("skips unavailable colors, even when their style is a strong match", () => {
    const grace = PRODUCTS[0];
    const ivory = grace.variants[0];
    const white = grace.variants[1];
    const onlyIvory = { ...grace, variants: [ivory, { ...white, stock: 0 }] };
    expect(suggestVeil([onlyIvory], answers)).toMatchObject({ color: "Ivory", matchesPalette: false });
    expect(suggestVeil([onlyIvory, PRODUCTS[3]], answers)?.product.slug).toEqual("luz-veil");
  });

  it("returns no recommendation when no styles are available", () => {
    const grace = PRODUCTS[0];
    expect(suggestVeil([{ ...grace, variants: [] }], answers)).toBeUndefined();
    expect(suggestVeil([{ ...grace, variants: [{ ...grace.variants[0], inStock: false }] }], answers)).toBeUndefined();
  });
});
