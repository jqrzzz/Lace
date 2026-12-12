import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { makeMockDb } from "@/test/supabase-mock";
import { normalizeSource, POST } from "./route";

let db: unknown;
vi.mock("@/lib/db", () => ({ getLaceDb: () => db }));

function signup(email = " Traveler@Example.com ") {
  return POST(new NextRequest("https://lace.test/api/newsletter", {
    method: "POST",
    body: JSON.stringify({ email, source: "traveler" }),
  }));
}

describe("newsletter signup", () => {
  afterEach(() => {
    db = null;
    vi.restoreAllMocks();
  });

  it("validates the address before trying to save it", async () => {
    expect((await signup("invalid")).status).toBe(400);
  });

  it("does not confirm when storage is unconfigured", async () => {
    db = null;
    const response = await signup();
    expect(response.status).toBe(503);
    expect(await response.json()).toHaveProperty("error");
  });

  it("does not confirm when the subscription fails to save", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    db = makeMockDb({
      upserts: { newsletter_subscribers: { data: null, error: { code: "unavailable" } } },
    }).db;
    const response = await signup();
    expect(response.status).toBe(503);
    expect(await response.json()).toHaveProperty("error");
  });

  it("confirms a saved signup with the normalized email and source", async () => {
    const handle = makeMockDb();
    db = handle.db;
    const response = await signup();
    expect(await response.json()).toEqual({ success: true });
    expect(handle.calls).toContainEqual({
      table: "newsletter_subscribers",
      op: "upsert",
      payload: { email: "traveler@example.com", source: "traveler", status: "active" },
    });
  });
});

describe("normalizeSource", () => {
  it("passes through every allowlisted plain source", () => {
    const allowed = [
      "footer",
      "popup",
      "checkout",
      "whatsapp",
      "shop",
      "home",
      "inline",
      "journal",
      "traveler",
    ];
    for (const src of allowed) {
      expect(normalizeSource(src)).toBe(src);
    }
  });

  it("preserves namespaced sources like journal:<slug> for attribution", () => {
    expect(normalizeSource("journal:bali-to-guadalajara")).toBe(
      "journal:bali-to-guadalajara",
    );
    expect(normalizeSource("campaign:spring-2026")).toBe("campaign:spring-2026");
  });

  it("falls back to 'footer' for unknown sources", () => {
    expect(normalizeSource("")).toBe("footer");
    expect(normalizeSource("totally-made-up")).toBe("footer");
    expect(normalizeSource("FOOTER")).toBe("footer");
  });

  it("rejects namespaced sources with invalid slug characters", () => {
    expect(normalizeSource("journal:has spaces")).toBe("footer");
    expect(normalizeSource("journal:UPPERCASE")).toBe("footer");
    expect(normalizeSource("journal:")).toBe("footer");
    expect(normalizeSource("journal:" + "a".repeat(81))).toBe("footer");
  });
});
