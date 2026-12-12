// Tests for /api/contact.
//
// Covers:
//   - Valid payload writes contact_messages and lightweight customer
//     (with ignoreDuplicates so an existing customer isn't overwritten).
//   - Validation rejects bad email / missing fields / too-long bodies.
//   - HTML in user input is escaped in the support-inbox email body
//     so a malicious submitter can't inject markup into mom's inbox.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { __resetForTests } from "@/lib/rate-limit";
import { makeMockDb, findCall } from "@/test/supabase-mock";

let dbInstance: unknown;

vi.mock("@/lib/db", () => ({
  getLaceDb: () => dbInstance,
  isLaceDbConfigured: () => true,
}));

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

import { POST } from "./route";

function postJSON(body: unknown): NextRequest {
  return new NextRequest("https://lace.test/api/contact", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function setup() {
  const handle = makeMockDb();
  dbInstance = handle.db;
  return handle;
}

beforeEach(() => {
  __resetForTests();
  vi.stubEnv("RESEND_API_KEY", "");
});

describe("POST /api/contact", () => {
  it("writes the message and upserts a lightweight customer", async () => {
    const handle = setup();
    const res = await POST(
      postJSON({
        name: "Patricia Gómez",
        email: "Patricia@Example.com",
        subject: "Sizing question",
        message: "Hello, will the Esperanza veil ship in time?",
      }),
    );
    expect(res.status).toBe(200);

    const insert = findCall(handle.calls, {
      table: "contact_messages",
      op: "insert",
    });
    expect(insert?.payload).toMatchObject({
      name: "Patricia Gómez",
      email: "Patricia@Example.com",
      subject: "Sizing question",
    });

    const upsert = findCall(handle.calls, {
      table: "customers",
      op: "upsert",
    });
    expect(upsert?.payload).toMatchObject({
      email: "patricia@example.com", // normalized to lower-case
      first_name: "Patricia",
      last_name: "Gómez",
    });
  });

  it("rejects an invalid email", async () => {
    setup();
    const res = await POST(
      postJSON({
        name: "Anon",
        email: "not-an-email",
        message: "x",
      }),
    );
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toContain("valid email");
  });

  it("rejects a missing name", async () => {
    setup();
    const res = await POST(
      postJSON({
        name: "",
        email: "a@b.co",
        message: "x",
      }),
    );
    expect(res.status).toBe(400);
  });

  it("rejects a too-long message", async () => {
    setup();
    const res = await POST(
      postJSON({
        name: "Anon",
        email: "a@b.co",
        message: "x".repeat(6000),
      }),
    );
    expect(res.status).toBe(400);
  });

  it("emails escaped text when the database is absent", async () => {
    dbInstance = null;
    vi.stubEnv("RESEND_API_KEY", "re_test");
    const fetchSpy = vi.fn().mockResolvedValue(Response.json({ id: "msg_123" }));
    globalThis.fetch = fetchSpy;
    const res = await POST(
      postJSON({
        name: "<script>alert(1)</script>",
        email: "x@example.com",
        subject: "&plain",
        message: "Hi <img onerror='alert(1)'>",
      }),
    );
    expect(res.status).toBe(200);
    const body = JSON.parse(fetchSpy.mock.calls[0][1].body);
    expect(body.html).toContain("&lt;script&gt;");
    expect(body.html).toContain("&lt;img");
    expect(body.html).not.toContain("<img");
    expect(body.reply_to).toBe("x@example.com");
  });

  it("rejects a multiline subject", async () => {
    const handle = setup();
    const res = await POST(postJSON({
      name: "Ana", email: "ana@example.com", subject: "A\nB", message: "Hello",
    }));
    expect(res.status).toBe(400);
    expect(handle.calls).toHaveLength(0);
  });
});

const idea = {
  name: "Ana",
  email: "ana@example.com",
  traveler: {
    kind: "motif",
    church: "Iglesia",
    city: " Bogotá ",
    country: "Colombia",
    note: "A flower beside the door",
    consent: true,
  },
};

describe("Traveler contributions", () => {
  it.each(["motif", "story"])("queues a private %s without creating a customer", async (kind) => {
    const handle = setup();
    const res = await POST(postJSON({
      ...idea, traveler: { ...idea.traveler, kind },
      message: "ignored", subject: "ignored",
    }));
    expect(res.status).toBe(200);
    expect(handle.calls).toHaveLength(1);
    const insert = findCall(handle.calls, { table: "contact_messages", op: "insert" });
    expect(insert?.payload).toMatchObject({
      tags: ["traveler", kind],
      subject: expect.stringMatching(/^Traveler Collection .*Bogotá$/),
      metadata: { traveler: { consent: true, city: "Bogotá", kind } },
      message: expect.stringContaining("A flower beside the door"),
    });
  });

  it.each([
    { consent: false }, { consent: "true" }, { city: " " },
    { country: "" }, { church: "" }, { note: " " }, { note: "a".repeat(1201) },
    { kind: "unknown" }, { city: "First\nSecond" },
  ])("rejects invalid fields before saving", async (changes) => {
    const handle = setup();
    const res = await POST(postJSON({ ...idea, traveler: { ...idea.traveler, ...changes } }));
    expect(res.status).toBe(400);
    expect(handle.calls).toHaveLength(0);
  });

  it("never claims receipt when delivery is simulated", async () => {
    dbInstance = null;
    const res = await POST(postJSON(idea));
    expect(res.status).toBe(503);
    expect((await res.json()).success).toBeUndefined();
  });

  it("returns an error if the insert fails and mail is unavailable", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    dbInstance = makeMockDb({
      inserts: { contact_messages: { data: null, error: { code: "UNAVAILABLE" } } },
    }).db;
    expect((await POST(postJSON(idea))).status).toBe(503);
  });

  it("accepts an inbox save even when mail fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    setup();
    vi.stubEnv("RESEND_API_KEY", "re_test");
    globalThis.fetch = vi.fn().mockResolvedValue(new Response("error", { status: 500 }));
    expect((await POST(postJSON(idea))).status).toBe(200);
  });

  it("limits repeated submissions before inbox writes", async () => {
    const handle = setup();
    for (let i = 0; i < 10; i++) await POST(postJSON(idea));
    expect((await POST(postJSON(idea))).status).toBe(429);
    expect(handle.calls).toHaveLength(10);
  });
});

describe("Private church requests", () => {
  const sender = { name: "Luz", email: "luz@example.test" };
  const churchRequest = { church: "Santa Ana", city: " Bogotá ", country: "Colombia", quantity: 3, consent: true };
  it("saves a private request without email or customer creation", async () => {
    const handle = setup();
    vi.stubEnv("RESEND_API_KEY", "fake");
    globalThis.fetch = vi.fn();
    const response = await POST(postJSON({ ...sender, churchRequest }));
    expect(response.status).toBe(200);
    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(handle.calls).toHaveLength(1);
    expect(handle.calls[0]).toMatchObject({ table: "contact_messages", op: "insert", payload: {
      tags: ["church-request"], subject: "Church veil request", message: expect.stringContaining("Veils requested · 3"),
      metadata: { churchRequest: { ...churchRequest, city: "Bogotá" } },
    } });
  });
  it.each([{ quantity: 0 }, { quantity: 1.2 }, { quantity: -1 }, { quantity: "2" },
    { church: "" }, { city: "123 Main Street" }, { country: "X\nY" }, { consent: false },
    { consent: "true" }, { address: "address" }, { names: ["private"] }])("rejects unsafe requests", async change => {
    const handle = setup();
    expect((await POST(postJSON({ ...sender, churchRequest: { ...churchRequest, ...change } }))).status).toBe(400);
    expect(handle.calls).toHaveLength(0);
  });
  it("reserves the subject and fails closed if the inbox is disconnected", async () => {
    dbInstance = null;
    expect((await POST(postJSON({ ...sender, subject: "Church veil request", message: "unstructured" }))).status).toBe(400);
    expect((await POST(postJSON({ ...sender, churchRequest }))).status).toBe(503);
  });
});
