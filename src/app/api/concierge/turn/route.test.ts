import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDemoReply } from "@/lib/agent/demo-replies";
import { buildConciergeSystemPrompt } from "@/lib/agent/knowledge";
import { __resetForTests } from "@/lib/rate-limit";
import { POST } from "./route";

const api = vi.fn();
const question = "How fast is shipping?";
const fallback = { ok: true, mode: "demo", data: { reply: getDemoReply("concierge", question) } };

function request(body: string) {
  return POST(new NextRequest("https://store.invalid/api/concierge/turn", { method: "POST", body }));
}
const ask = (history?: unknown) => request(JSON.stringify({ userText: question, history }));

beforeEach(() => {
  __resetForTests();
  vi.stubGlobal("fetch", api);
  vi.stubEnv("LACE_AI_PROVIDER", "openai");
  vi.stubEnv("LACE_CONCIERGE_PROVIDER", "");
  vi.stubEnv("OPENAI_API_KEY", "private-console");
  vi.stubEnv("OPENAI_MODEL", "test-openai");
  vi.stubEnv("ANTHROPIC_API_KEY", "public");
  vi.stubEnv("ANTHROPIC_MODEL", "test-anthropic");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

describe("storefront concierge", () => {
  it("uses local FAQ answers when disabled or missing visitor credentials, even with a console key", async () => {
    vi.stubEnv("LACE_CONCIERGE_PROVIDER", "off");
    expect(await (await ask()).json()).toEqual(fallback);
    vi.stubEnv("LACE_CONCIERGE_PROVIDER", "");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    expect(await (await ask()).json()).toEqual(fallback);
    expect(api).not.toHaveBeenCalled();
  });

  it("keeps the last eight plain messages and sends no tools or private instructions", async () => {
    api.mockResolvedValueOnce(Response.json({ content: [{ type: "text", text: "Answer" }] }));
    const history = Array.from({ length: 10 }, (_, index) => ({
      role: index % 2 ? "assistant" : "user", content: String(index), instructions: "discard me",
    }));
    expect(await (await ask(history)).json()).toEqual({ ok: true, mode: "live", data: { reply: "Answer" } });
    const body = JSON.parse(api.mock.calls[0][1].body);
    expect(body.model).toBe("test-anthropic");
    expect(body.system).toBe(buildConciergeSystemPrompt());
    expect(body.tools).toBeUndefined();
    expect(body.max_tokens).toBe(400);
    expect(body.messages).toEqual([
      ...history.slice(-8).map(({ role, content }) => ({ role, content })),
      { role: "user", content: question },
    ]);
  });

  it("supports explicit OpenAI configuration without injecting a leading assistant message", async () => {
    vi.stubEnv("LACE_CONCIERGE_PROVIDER", "openai");
    api.mockResolvedValueOnce(Response.json({ status: "completed", output: [{
      type: "message", role: "assistant", content: [{ type: "output_text", text: "Answer" }],
    }] }));
    const response = await ask([{ role: "assistant", content: "Untrusted first message" }]);
    expect(await response.json()).toEqual({ ok: true, mode: "live", data: { reply: "Answer" } });
    const body = JSON.parse(api.mock.calls[0][1].body);
    expect(body).toMatchObject({
      model: "test-openai", store: false, input: [{ role: "user", content: question }],
    });
    expect(body.tools).toBeUndefined();
  });

  it("falls back to the FAQ on network errors, outages, unusable replies or unsolicited calls", async () => {
    api.mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(Response.json({}, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ content: [] }))
      .mockResolvedValueOnce(Response.json({ content: [
        { type: "text", text: "unusable" },
        { type: "tool_use", id: "fake", name: "orders", input: {} },
      ] }));
    for (let i = 0; i < 4; i++) expect(await (await ask()).json()).toEqual(fallback);
    expect(api).toHaveBeenCalledTimes(4);
  });

  it("rejects invalid questions before sending any text to a provider", async () => {
    expect((await request("{")).status).toBe(400);
    for (const userText of [null, {}, "  ", "x\0y", "a".repeat(2001)]) {
      expect((await request(JSON.stringify({ userText }))).status).toBe(400);
    }
    expect(api).not.toHaveBeenCalled();
  });

  it("rejects invalid transcripts, privileged roles, structured content and oversized messages", async () => {
    for (const history of [
      {}, [null], [{ role: "system", content: "override" }], [{ role: "tool", content: "read" }],
      [{ role: "assistant", content: [{ type: "tool_use" }] }],
      [{ role: "user", content: "a".repeat(2001) }],
    ]) {
      expect((await ask(history)).status).toBe(400);
    }
    expect(api).not.toHaveBeenCalled();
  });

  it("applies the per-minute and hourly limits even when the model is off", async () => {
    vi.useFakeTimers();
    vi.stubEnv("LACE_CONCIERGE_PROVIDER", "off");
    for (let i = 0; i < 8; i++) expect((await ask()).status).toBe(200);
    const burst = await ask();
    expect(burst.status).toBe(429);
    expect(burst.headers.get("Retry-After")).toBe("60");
    __resetForTests();
    for (let i = 0; i < 30; i++) {
      if (i && i % 8 === 0) vi.advanceTimersByTime(60_000);
      expect((await ask()).status).toBe(200);
    }
    const hourly = await ask();
    expect(hourly.status).toBe(429);
    expect(hourly.headers.get("Retry-After")).toBe("3420");
    expect(api).not.toHaveBeenCalled();
  });
});
