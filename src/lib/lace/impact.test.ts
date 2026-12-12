import { afterEach, describe, expect, it, vi } from "vitest";
import { getImpact } from "./impact";
import { decisionSchema, demoReview } from "./mission-review";

const fixture = {
  city: "Puebla", country: "México", latitude: 19.04, longitude: -98.2, quantity: 3,
  deliveredAt: "2026-03-24T00:00:00+00:00", story: "An approved story.",
};

function published(response: unknown) {
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://lace.invalid");
  vi.stubGlobal("fetch", vi.fn(async (input: string) => {
    expect(new URL(input).pathname).toBe("/rest/v1/rpc/published_mission_impact");
    return Response.json(response);
  }));
}

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("public impact projection", () => {
  it("drops all private fields and uses exactly the consented gift count", async () => {
    published({ count: 1, entries: [{ ...fixture, gift_id: "private", notes: "private", orders: [{}] }] });
    expect(await getImpact()).toEqual({ demo: false, entries: [fixture] });
  });
  it("keeps a live empty ledger empty", async () => {
    published({ count: 0, entries: [] });
    expect(await getImpact()).toEqual({ demo: false, entries: [] });
  });
  it("rejects mismatched counts and malformed quantities", async () => {
    published({ count: 2, entries: [fixture] });
    await expect(getImpact()).rejects.toThrow("incomplete");
    published({ count: 1, entries: [{ ...fixture, quantity: 0 }] });
    await expect(getImpact()).rejects.toThrow("incomplete");
  });
  it("marks disconnected examples and hides private stories", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    const result = await getImpact();
    expect(result.demo).toBe(true);
    expect(result.entries.length).toBeGreaterThan(0);
    expect(result.entries.every(row => row.story === null)).toBe(true);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://lace.invalid");
    await expect(getImpact()).rejects.toThrow("not configured");
  });
});

describe("explicit owner publication", () => {
  const release = { decision: "publish", revision: 1, consent: true, checked: true,
    city: fixture.city, country: fixture.country, latitude: fixture.latitude, longitude: fixture.longitude, story: fixture.story } as const;
  it("rejects accidental personal details and missing confirmations", () => {
    expect(decisionSchema.safeParse(release).success).toBe(true);
    for (const invalid of [{ consent: false }, { checked: false }, { latitude: 91 }, { story: "phone 123 456 7890" },
      { city: "person@example.com" }, { story: "https://private-link.test" }, { story: "A".repeat(401) }, { notes: "private" }]) {
      expect(decisionSchema.safeParse({ ...release, ...invalid }).success).toBe(false);
    }
  });
  it("can withdraw the release while keeping verification, then remove evidence", () => {
    const verified = demoReview("sample", null, { decision: "verify", reference: "LOG-012", confirmed: true, revision: 0 });
    const published = demoReview("sample", verified, release);
    expect(published).toMatchObject({ public_story: fixture.story, revision: 2 });
    const withdrawn = demoReview("sample", published, { decision: "withdraw", revision: 2 });
    expect(withdrawn).toMatchObject({ published_at: null, public_story: null, city: null, proof_reference: "LOG-012" });
    expect(demoReview("sample", withdrawn, { decision: "revoke", revision: 3 })).toMatchObject({
      proof_reference: null, verified_at: null, revision: 4,
    });
  });
});
