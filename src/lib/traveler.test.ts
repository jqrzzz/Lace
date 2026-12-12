import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EDITIONS, embroideryAlt, localizeEdition, readPassport } from "./traveler";
import { PRODUCTS } from "./products";

describe("Traveler Collection", () => {
  it("keeps each community, number and symbol distinct, outside the sale catalog", () => {
    for (const field of ["number", "slug", "motif", "communityId"] as const) {
      expect(new Set(EDITIONS.map(e => e[field])).size).toBe(EDITIONS.length);
    }
    for (const edition of EDITIONS) {
      expect(edition.church).toBeTruthy();
      expect(PRODUCTS.some(p => p.slug === edition.slug)).toBe(false);
      for (const path of [edition.portrait, edition.detail, `/brand/${edition.slug}-label.svg`, `/brand/${edition.slug}.svg`]) {
        expect(existsSync(`public${path}`), path).toBe(true);
      }
    }
  });

  it("pairs each edition with a standalone engraved pendant and a macro illustration", () => {
    expect(EDITIONS.map(item => item.finish)).toEqual(["gold", "rose", "copper", "silver"]);
    for (const { slug, finish, city } of EDITIONS) {
      const svg = readFileSync(`public/brand/${slug}-label.svg`, "utf8");
      expect(svg).toContain(city);
      expect(svg).toContain(`data-finish="${finish}"`);
      expect(svg).toContain("Ø 19 mm");
      expect(svg).not.toMatch(/<image|<script|<foreignObject|woven label/i);
      expect(existsSync(`public/images/pendant/${finish}.webp`)).toBe(true);
    }
  });

  it.each(["traveler-collection", "coleccion-viajera"])("ships a localized %s PDF with working destinations", file => {
    const bytes = readFileSync(`public/brand/${file}.pdf`);
    expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
    const prefix = file === "coleccion-viajera" ? "/es" : "";
    for (const path of [...EDITIONS.map(edition => edition.href), "/design", "/traveler/contribute"]) {
      expect(bytes.includes(`https://lacebylaluz.com${prefix}${path}`), path).toBe(true);
    }
  });

  it("localizes design details without changing saved editions or the catalog", () => {
    const stored = JSON.stringify(EDITIONS.map(item => item.slug));
    const saved = readPassport(stored);
    const translated = saved.map(item => localizeEdition(item, "es"));
    expect(translated.map(item => item.country)).toEqual(["México", "Filipinas", "Kenia", "Colombia"]);
    expect(translated.map(item => item.motif)).toEqual(["Sol de la mañana", "Sampaguita", "Acacia", "Cumbres andinas"]);
    for (const [index, edition] of translated.entries()) {
      const original = EDITIONS[index];
      expect(localizeEdition(edition, "en")).toBe(original);
      expect(edition.story).not.toBe(original.story);
      expect(edition.stitch).not.toBe(original.stitch);
      expect(embroideryAlt(edition, "es")).toContain("hilo dorado sobre encaje");
      for (const key of ["slug", "number", "href", "communityId", "detail", "portrait", "finish"] as const) {
        expect(edition[key]).toBe(original[key]);
      }
    }
    expect(readPassport(stored)).toEqual(EDITIONS);
  });

  it("recovers from missing, corrupt or stale passport data", () => {
    for (const value of [null, "{", "null", "{}", '["unknown"]']) {
      expect(readPassport(value)).toEqual([]);
    }
    expect(readPassport('["bogota","unknown",4,"manila","bogota"]').map(e => e.city))
      .toEqual(["Manila", "Bogotá"]);
  });
});
