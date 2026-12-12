import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EDITIONS, localizeEdition } from "@/lib/traveler";
import HemStudy from "./HemStudy";
import { finishFor } from "./Pendant";

describe("Chalina embroidery", () => {
  it.each(["en", "es"] as const)("gives each motif its city name, lettering view and rosette in %s", lang => {
    for (const source of EDITIONS) {
      const edition = localizeEdition(source, lang);
      const html = renderToStaticMarkup(createElement(HemStudy, { lang, slug: edition.slug }));
      expect(html).toContain(edition.detail);
      expect(html).toContain(edition.motif.toLowerCase());
      expect(html).toContain(">" + edition.city.toUpperCase() + "</textPath>");
      expect(html).toContain('/brand/rosette.svg');
      expect(html).toContain(lang === "es" ? "Nombre" : "City name");
      expect(html).toContain(lang === "es" ? "Dije" : "Pendant");
      expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
    }
  });

  it("matches each city to a consistent finish in both languages", () => {
    for (const edition of EDITIONS) {
      expect(finishFor(edition.color)).toBe(edition.finish);
      expect(finishFor(localizeEdition(edition, "es").color)).toBe(edition.finish);
    }
    expect(finishFor("Pearl White")).toBe("silver");
    expect(finishFor("Blush Floral")).toBe("rose");
    expect(finishFor("Warm Gold")).toBe("gold");
    expect(finishFor("Olive")).toBe("copper");
  });

  it("keeps the standard hem free of destination embroidery", () => {
    const html = renderToStaticMarkup(createElement(HemStudy, { lang: "es" }));
    expect(html).toContain("/images/shop/grace-detail.webp");
    expect(html).toContain("/brand/rosette.svg");
    expect(html).not.toContain("<textPath");
    expect(html).not.toContain("Nombre");
  });

  it("pairs a suggested city with the selected design, retaining accents and bounding long names", () => {
    const city = "San Cristóbal de las Casas";
    const html = renderToStaticMarkup(createElement(HemStudy, { slug: "manila", lang: "es", city }));
    expect(html).toContain("/images/traveler/manila.webp");
    expect(html).toContain("sampaguita");
    expect(html).toContain(city);
    expect(html).toContain(">SAN CRISTÓBAL</textPath>");
    expect(html).toContain(">DE LAS CASAS</textPath>");
    expect(html).not.toContain(">MANILA</textPath>");
    const long = "A".repeat(64);
    const overflow = renderToStaticMarkup(createElement(HemStudy, { slug: "manila", lang: "es", city: long }));
    expect(overflow).toContain(long);
    expect(overflow).toContain("…</textPath>");
    expect(overflow).toContain(">" + "A".repeat(18) + "</textPath>");
  });

  it("keeps full place names with parenthetical details legible in three lines", () => {
    const city = "Ciudad Guadalupe Victoria (Kilómetro Cuarenta y Tres)";
    const html = renderToStaticMarkup(createElement(HemStudy, { slug: "guadalajara", lang: "es", city }));
    const lines = Array.from(html.matchAll(/<textPath[^>]*>([^<]+)<\/textPath>/g), match => match[1]);
    expect(lines).toHaveLength(3);
    expect(lines.join(" ")).toBe(city.toUpperCase());
  });

  it("keeps lettering and the brand mark independent when two studies are in view", () => {
    const html = renderToStaticMarkup(createElement("div", null,
      createElement(HemStudy, { lang: "en", slug: "bogota" }),
      createElement(HemStudy, { lang: "en", slug: "nairobi" }),
    ));
    const ids = Array.from(html.matchAll(/ id="([^"]+)"/g), match => match[1]);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
