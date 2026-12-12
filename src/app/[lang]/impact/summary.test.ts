import { describe, it, expect } from "vitest";
import { summarize, yearOf } from "./summary";

const entry = { city: "León", country: "México", latitude: 21.1, longitude: -101.7,
  quantity: 5, deliveredAt: "2026-01-01T01:23:00+02:00", story: null };

describe("giving ledger", () => {
  it("groups multiple deliveries to a city by UTC delivery year, with each story and month once", () => {
    expect(yearOf(entry)).toBe("2025");
    const january = { ...entry, deliveredAt: "2026-01-15T00:00:00Z", story: "Gracias" };
    const { places, total } = summarize([entry, january, { ...january, quantity: 2, city: "LEÓN" }], "2026");
    expect(total).toBe(7);
    expect(places).toHaveLength(1);
    expect(places[0]).toMatchObject({ quantity: 7, months: ["2026-01"], stories: ["Gracias"] });
  });
  it("keeps cities in different countries separate and skips absent stories", () => {
    const { places, total } = summarize([entry, { ...entry, country: "España" }], "");
    expect(total).toBe(10);
    expect(places.map(p => p.stories)).toEqual([[], []]);
    expect(places[0].id).not.toBe(places[1].id);
    expect(summarize([], "")).toEqual({ places: [], total: 0 });
  });
});
