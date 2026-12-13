import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EDITIONS, localizeEdition } from "@/lib/traveler";
import HemStudy, { HemArt } from "./HemStudy";
import { finishFor } from "./Pendant";
import { studies } from "./MetalThread";

describe("Chalina embroidery", () => {
  it.each(["en", "es"] as const)("shows only the embroidery and disc on the hem in %s", lang => {
    for (const source of EDITIONS) {
      const edition = localizeEdition(source, lang);
      const html = renderToStaticMarkup(createElement(HemStudy, { lang, slug: edition.slug }));
      expect(html).toContain(edition.detail);
      expect(html).toContain(edition.motif);
      expect(html).toContain(`data-finish="${edition.finish}"`);
      expect(html).toContain(lang === "es" ? "Bordado" : "Embroidery");
      expect(html).toContain(lang === "es" ? "Dije" : "Pendant");
      expect(html.match(/aria-pressed="true"/g)).toHaveLength(1);
      expect(html).not.toMatch(/<svg|<textPath|City name|Nombre|Lettering/);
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

  it("keeps the disc in frame and magnifies a different part of the same fabric for each detail", () => {
    for (const { slug, detail } of EDITIONS) {
      const [x, y, radius] = studies[slug].disc;
      expect(Math.min(x, y, 576 - x, 384 - y)).toBeGreaterThan(radius);
      const transforms = new Set<string>();
      for (const view of ["hem", "motif", "rosette"] as const) {
        const html = renderToStaticMarkup(createElement(HemArt, { slug, lang: "en", detail: view }));
        expect(html).toContain(detail);
        expect(html).not.toMatch(/NaN|Infinity/);
        const transform = html.match(/transform:([^"]+)/)?.[1];
        expect(transform).toBeDefined();
        transforms.add(transform!);
      }
      expect(transforms.size).toBe(3);
    }
  });

  it("keeps colors independent when the print and screen versions share the page", () => {
    const props = { lang: "en", slug: "bogota", thread: "garnet", finish: "copper" } as const;
    const html = renderToStaticMarkup(createElement("div", null,
      createElement(HemArt, props), createElement(HemArt, props),
    ));
    const ids = Array.from(html.matchAll(/ id="([^"]+)"/g), match => match[1]);
    expect(ids).toHaveLength(8);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [, target] of html.matchAll(/url\(#([^)]+)\)/g)) expect(ids).toContain(target);
  });
});
