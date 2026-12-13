import { describe, expect, it } from "vitest";
import {
  calendarDays, channels, compose, destination, handoff, lines, parseCampaign, readSample, samples, validChange,
} from "./marketing";

const id = "ca3dcab3-5b52-40cf-b523-c4707c98efd1";
const draft = compose(id, "2028-02-29", "Traveler", "Email");

describe("bilingual campaign copy", () => {
  it("offers English and Mexican Spanish copy for each collection and format", () => {
    for (const line of lines) for (const channel of channels) {
      const item = compose(id, draft.planned_on, line, channel);
      expect(parseCampaign(item)).toEqual(item);
      expect(item.en_body).not.toEqual(item.es_body);
      expect(item.en_title).not.toEqual(item.es_title);
      const approved = {...item, revision: 3, stage: "approved" as const};
      const es = handoff(approved, "es");
      expect(es).toContain(item.es_body);
      expect(es).not.toContain(item.en_title);
      expect(es.endsWith(destination(line, "es"))).toBe(true);
      expect(handoff(approved, "en")).toContain(item.en_title);
    }
    expect(destination("Traveler", "es")).toBe("/es/traveler");
    expect(destination("Essentials", "en")).toBe("/shop?collection=Essentials");
  });

  it("describes the shoulder-length drape and identifies the proposed pendant as a preview", () => {
    const sample = compose(id, draft.planned_on, "Essentials", "Social");
    expect(sample.en_body).toContain("on the shoulders");
    expect(sample.es_body).toContain("sobre los hombros");
    expect(draft.en_body).toMatch(/rosette pendant.*previews/);
    expect(draft.es_body).toMatch(/dije.*propuestas ilustradas/);
  });

  it("rejects malformed dates, extra fields, header injection, links and common accidental secrets", () => {
    for (const invalid of [
      { planned_on: "2027-02-29" }, { planned_on: "2028-02-30" }, { owner_id: id },
      { recipients: [] }, { en_title: "Hello\nextra" }, { es_body: "paste <img>" },
      { en_body: "See https://example.org" }, { es_body: "correo@example.org" }, { en_body: "Call +1 555 555 1234" },
      { en_body: "sk_test_" + "x".repeat(24) }, { en_body: "Hidden\u200bcharacter" },
      { channel: "Push" }, { stage: "approved" }, { stage: "published" }, { revision: -1 },
      { es_body: "" }, { en_title: "a".repeat(121) }, { en_body: "a".repeat(3001) },
    ]) expect(parseCampaign({...draft, ...invalid})).toBeNull();
  });

  it("requires a saved draft, separate review, and unchanged copy for approval", () => {
    const saved = {...draft, revision: 1};
    const review = {...saved, stage: "review" as const};
    const approved = {...saved, stage: "approved" as const};
    const archive = {...saved, stage: "archived" as const};
    expect(validChange(undefined, draft)).toBe(true);
    expect(validChange(undefined, saved)).toBe(false);
    expect(validChange(saved, {...saved, en_title: "New title"})).toBe(true);
    expect(validChange(saved, approved)).toBe(false);
    expect(validChange(saved, review)).toBe(true);
    expect(validChange(review, {...approved, es_title: "Otra ciudad"})).toBe(false);
    expect(validChange(review, {...approved, revision: 2})).toBe(false);
    expect(validChange(review, approved)).toBe(true);
    expect(validChange(approved, archive)).toBe(true);
    expect(validChange(archive, approved)).toBe(false);
    expect(validChange(archive, saved)).toBe(true);
    for (const item of [draft, review, archive]) expect(() => handoff(item, "en")).toThrow();
  });

  it("lays out whole weeks in UTC and validates the tab's demo data on load", () => {
    const days = calendarDays("2028-02");
    expect(days.length % 7).toBe(0);
    expect(days[2]).toBe("2028-02-01");
    expect(days.filter(Boolean).at(-1)).toBe("2028-02-29");
    const fallback = samples("2028-02-01");
    expect(readSample(JSON.stringify(fallback), [])).toEqual(fallback);
    for (const value of ["{", JSON.stringify([draft]), JSON.stringify([fallback[0], fallback[0]])]) {
      expect(readSample(value, fallback)).toBe(fallback);
    }
  });
});
