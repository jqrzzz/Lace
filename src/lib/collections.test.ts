import { describe, expect, it } from "vitest";
import { collectionStory, formatRange, TRAVELER_PRICE } from "./collections";

describe("collection notes", () => {
  it("uses the current dollar range and keeps unknown prices blank", () => {
    expect(formatRange([54, 49, 56, 55.5], "en")).toBe("$49–$56");
    expect(formatRange([TRAVELER_PRICE, TRAVELER_PRICE], "es")).toBe("$78 USD");
    expect(formatRange([0, 2.75], "en")).toBe("$0–$2.75");
    expect(formatRange([NaN, -2, Infinity], "es")).toBe("");
  });
  it("does not make material claims for unrecognized lines", () => {
    expect(collectionStory("Other", "es")).toBe("");
    expect(collectionStory("Traveler", "es")).toContain("bordar");
  });
});
