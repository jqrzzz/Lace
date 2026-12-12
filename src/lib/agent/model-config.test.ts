import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getConsoleModel, getConciergeModel } from "./model-config";

beforeEach(() => {
  for (const name of ["LACE_CONCIERGE_PROVIDER", "LACE_AI_PROVIDER", "OPENAI_API_KEY", "OPENAI_MODEL", "ANTHROPIC_API_KEY", "ANTHROPIC_MODEL"]) {
    vi.stubEnv(name, "");
  }
});
afterEach(() => { vi.unstubAllEnvs(); });

describe("Console model descriptor", () => {
  it("keeps the storefront independent of an OpenAI console", () => {
    vi.stubEnv("OPENAI_API_KEY", "example");
    vi.stubEnv("LACE_AI_PROVIDER", "openai");
    expect(getConciergeModel().ready).toBe(false);
    vi.stubEnv("ANTHROPIC_API_KEY", "old-store");
    expect(getConciergeModel()).toMatchObject({ provider: "anthropic", ready: true });
    vi.stubEnv("LACE_CONCIERGE_PROVIDER", "openai");
    expect(getConciergeModel()).toMatchObject({ provider: "openai", ready: true });
    vi.stubEnv("LACE_CONCIERGE_PROVIDER", "local");
    expect(getConciergeModel().ready).toBe(false);
    expect(getConsoleModel().ready).toBe(true);
  });

  it("uses OpenAI when only that key is configured and never returns the key", () => {
    expect(getConsoleModel().ready).toBe(false);
    vi.stubEnv("OPENAI_API_KEY", "open-ai-key");
    expect(getConsoleModel()).toEqual({ provider: "openai", model: "gpt-4.1-mini", ready: true });
  });

  it("keeps the existing provider until explicitly changed when both are configured", () => {
    vi.stubEnv("OPENAI_API_KEY", "first");
    vi.stubEnv("ANTHROPIC_API_KEY", "second");
    vi.stubEnv("ANTHROPIC_MODEL", "anthropic-test");
    vi.stubEnv("OPENAI_MODEL", "openai-test");
    expect(getConsoleModel()).toEqual({ provider: "anthropic", model: "anthropic-test", ready: true });
    vi.stubEnv("LACE_AI_PROVIDER", "openai");
    expect(getConsoleModel()).toEqual({ provider: "openai", model: "openai-test", ready: true });
  });

  it("fails closed when the chosen provider is missing a key or unavailable", () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "configured");
    vi.stubEnv("LACE_AI_PROVIDER", "openai");
    expect(getConsoleModel().ready).toBe(false);
    vi.stubEnv("LACE_AI_PROVIDER", "unknown");
    expect(getConsoleModel().ready).toBe(false);
  });

  it.each(["sk-hidden", "test-key", "a\nthing", "/url", "a".repeat(200)])("hides invalid model labels", model => {
    vi.stubEnv("OPENAI_API_KEY", "test-key");
    vi.stubEnv("OPENAI_MODEL", model);
    expect(getConsoleModel()).toEqual({ provider: "openai", model: "", ready: false });
  });
});
