import { describe, expect, it } from "vitest";
import { PRODUCTS } from "./products";
import { colorName, displayPrice, productCopy, productName } from "./catalog-i18n";

describe("Spanish storefront catalog", () => {
  it.each(PRODUCTS)("translates $name without changing inventory, names or variant keys", product => {
    const before = structuredClone(product);
    const es = productCopy(product, "es");
    const en = productCopy(product, "en");

    expect(product).toMatchObject(en);
    for (const field of ["name", "collection", "style", "description", "tagline"] as const) {
      expect(es[field]).not.toBe(en[field]);
      expect(es[field]).toBeTruthy();
    }
    for (const field of ["features", "care"] as const) {
      expect(es[field]).toHaveLength(en[field].length);
      expect(es[field].every(text => text && !en[field].includes(text))).toBe(true);
    }
    for (const { color } of product.variants) {
      expect(colorName(color, "es")).not.toBe(color);
      expect(colorName(color, "en")).toBe(color);
    }
    expect(product).toEqual(before);
  });

  it.each(PRODUCTS)("describes $name as a shoulder-length chalina in both languages", product => {
    for (const lang of ["en", "es"] as const) {
      const copy = productCopy(product, lang);
      expect(copy.description).toMatch(/chalina/i);
      expect(copy.features).toContain(lang === "es" ? "Talla única · A los hombros" : "One size · Shoulder length");
      expect(JSON.stringify(copy)).not.toMatch(/cathedral|catedral|mantilla|full coverage|caída larga|short chalina|chalina corta|above the shoulders|arriba de los hombros/i);
    }
  });

  it("uses actual merchant copy for unknown or changed products", () => {
    const update = { ...PRODUCTS[0], name: "Custom lace", description: "Custom description", care: ["Dry clean"] };
    expect(productCopy(update, "es")).toMatchObject({ name: update.name, description: update.description, care: update.care });
    expect(colorName("Copper", "es")).toBe("Copper");
    expect(productName("Other Veil", "es")).toBe("Other Veil");
  });

  it("keeps prices in U.S. dollars at either locale", () => {
    expect(displayPrice(49, "es")).toBe("$49 USD");
    expect(displayPrice(49.95, "es")).toBe("$49.95 USD");
    expect(displayPrice(49.95, "en")).toBe("$49.95");
  });
});
