import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BRAND_VOICE, BUSINESS_FACTS } from "@/lib/agent/knowledge";
import { POST } from "./route";

const { actor } = vi.hoisted(() => ({ actor: vi.fn() }));
vi.mock("@/lib/admin-auth", () => ({ getAdminActor: actor }));
const api = vi.fn();

function request(body: string) {
  return POST(new NextRequest("https://store.invalid/api/ai", { method: "POST", body }));
}
const draft = (prompt: unknown = "Draft a caption") => request(JSON.stringify({ prompt }));

beforeEach(() => {
  vi.stubGlobal("fetch", api);
  vi.stubEnv("LACE_AI_PROVIDER", "openai");
  vi.stubEnv("OPENAI_MODEL", "test-writer");
  vi.stubEnv("OPENAI_API_KEY", "test");
  vi.stubEnv("ANTHROPIC_API_KEY", "test-other");
  actor.mockResolvedValue({ id: "member", role: "staff" });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

describe("admin copywriting", () => {
  it("checks sign-in, staff role and demo status before requesting a draft", async () => {
    actor.mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ role: "viewer" })
      .mockResolvedValueOnce({ id: "demo", role: "owner" });
    expect((await draft()).status).toBe(401);
    expect((await draft()).status).toBe(403);
    expect((await draft()).status).toBe(403);
    expect(api).not.toHaveBeenCalled();
  });

  it("rejects malformed or oversized prompts before trimming", async () => {
    expect((await request("invalid JSON")).status).toBe(400);
    for (const prompt of [null, {}, ["prompt"], "   ", "x\0y", "x" + " ".repeat(4000)]) {
      expect((await draft(prompt)).status).toBe(400);
    }
    expect(api).not.toHaveBeenCalled();
  });

  it("does not echo prompts or switch providers if the selected key is missing", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    const response = await draft("private");
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain("private");
    expect(api).not.toHaveBeenCalled();
  });

  it("grounds the writer in brand facts with no tools and preserves the legacy envelope", async () => {
    api.mockResolvedValueOnce(Response.json({ status: "completed", output: [{
      type: "message", role: "assistant", content: [{ type: "output_text", text: "Copy" }],
    }] }));
    const prompt = "a".repeat(4000);
    expect(await (await draft(prompt)).json()).toEqual({ response: "Copy" });
    const body = JSON.parse(api.mock.calls[0][1].body);
    expect(body).toMatchObject({
      model: "test-writer", store: false, max_output_tokens: 1024,
      input: [{ role: "user", content: prompt }],
    });
    expect(body.instructions).toContain(BRAND_VOICE);
    expect(body.instructions).toContain(BUSINESS_FACTS.availability);
    expect(body.instructions).not.toContain("$49");
    expect(body.tools).toBeUndefined();
  });

  it("supports owner requests with Anthropic and hides provider errors", async () => {
    actor.mockResolvedValue({ id: "member", role: "owner" });
    vi.stubEnv("LACE_AI_PROVIDER", "anthropic");
    vi.stubEnv("ANTHROPIC_MODEL", "test-other-model");
    api.mockResolvedValueOnce(Response.json({ content: [{ type: "text", text: "Draft" }] }))
      .mockResolvedValueOnce(Response.json({ error: "sensitive" }, { status: 429 }));
    expect(await (await draft("  Caption  ")).json()).toEqual({ response: "Draft" });
    expect(JSON.parse(api.mock.calls[0][1].body)).toMatchObject({
      model: "test-other-model", messages: [{ role: "user", content: "Caption" }],
    });
    const response = await draft();
    expect(response.status).toBe(429);
    expect(await response.text()).not.toContain("sensitive");
    expect(api).toHaveBeenCalledTimes(2);
  });
});
