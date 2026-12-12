import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EDITIONS, readPassport } from "./traveler";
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

  it("recovers from missing, corrupt or stale passport data", () => {
    for (const value of [null, "{", "null", "{}", '["unknown"]']) {
      expect(readPassport(value)).toEqual([]);
    }
    expect(readPassport('["bogota","unknown",4,"manila","bogota"]').map(e => e.city))
      .toEqual(["Manila", "Bogotá"]);
  });
});
