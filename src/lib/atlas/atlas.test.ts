import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EDITIONS } from "@/lib/traveler";
import { countries, designs, findChurches, images, photoTour, places, proposal, resolveStudy, studyQuery } from ".";
import source from "./source.json";

describe("Traveler atlas", () => {
  it("keeps the Mi Iglesia snapshot distinct from edition pins and drops private details", () => {
    expect(places.length).toBe(source.churches + EDITIONS.length);
    expect(countries.length).toBe(source.countries);
    expect(new Set(places.map(p => p.id)).size).toBe(places.length);
    expect(designs.map(p => p.edition)).toEqual(EDITIONS.map(e => e.slug));
    for (const item of places) {
      expect(Math.abs(item.latitude)).toBeLessThanOrEqual(90);
      expect(Math.abs(item.longitude)).toBeLessThanOrEqual(180);
      expect(item.latitude).toBe(+item.latitude.toFixed(2));
      expect(item.longitude).toBe(+item.longitude.toFixed(2));
      expect(Object.keys(item).every(k => ["id", "city", "name", "region", "code", "longitude", "latitude", "edition"].includes(k))).toBe(true);
    }
  });

  it("preserves the photo, author, origin and license for each venue", () => {
    expect(findChurches("", "", true)).toHaveLength(photoTour.length);
    for (const place of photoTour) {
      const image = images.get(place.id)!;
      expect(image.author).toBeTruthy();
      expect(image.licenseUrl).toMatch(/^https:\/\//);
      expect(image.source).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
      expect(existsSync("public" + image.src)).toBe(true);
    }
  });

  it("searches the whole directory by locality, congregation and either language", () => {
    expect(findChurches("bogota quiroga", "CO")[0]?.city).toBe("Bogotá");
    expect(findChurches("Guadalajara hermosa", "MX", true)[0]?.id).toBe("mx-guadalajara-hermosa-provincia");
    expect(findChurches("Guadalajara hermosa", "CA")).toEqual([]);
    expect(findChurches("estados unidos", "US")).toEqual(findChurches("United States", "US"));
    expect(findChurches("London", "GB").length).toBeGreaterThan(0);
  });

  it("keeps only known church and motif IDs and never supplies permission or personal details", () => {
    const church = findChurches("Guadalajara hermosa", "MX")[0];
    const query = Object.fromEntries(new URLSearchParams(studyQuery(church, EDITIONS[1])));
    const study = resolveStudy(query);
    expect(study).toEqual({ place: church, motif: EDITIONS[1] });
    const es = proposal(query, "es");
    expect(es).toEqual({church: church.name, city: church.city, country: "México", motif: expect.stringContaining("Sampaguita")});
    for (const lang of ["en", "es"] as const) {
      const suggestion = proposal(query, lang);
      expect(suggestion?.city).toBe(church.city);
      expect(suggestion?.motif).toContain("Sampaguita");
      expect(suggestion?.motif).not.toContain(church.city);
    }
    expect(proposal({church: "series-nairobi"}, "en")?.church).toBe("");
    expect(proposal({church: "unknown"}, "es")).toBeUndefined();
    expect(proposal({church: [church.id]}, "es")).toBeUndefined();
    expect(resolveStudy({ church: "series-bogota", design: "__proto__" }).motif.slug).toBe("bogota");
  });
});
