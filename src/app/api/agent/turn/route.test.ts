import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

const { actor, read, append } = vi.hoisted(() => ({
  actor: vi.fn(), read: vi.fn(), append: vi.fn(),
}));
vi.mock("@/lib/admin-auth", () => ({ getAdminActor: actor, actorLabel: () => "Editor" }));
vi.mock("@/lib/agent/store", () => ({ listMessagesStore: read, appendMessage: append }));

afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

describe("admin chat permissions and availability", () => {
  it.each([
    [null, "test", 401], ["viewer", "test", 403],
    ["owner", "", 503], ["staff", "  ", 503], ["staff", "test", 400],
  ] as const)("stops before reading or writing a transcript for %s (%s)", async (role, key, expected) => {
    actor.mockResolvedValueOnce(role ? { role } : null);
    vi.stubEnv("ANTHROPIC_API_KEY", key);
    const res = await POST(new NextRequest("https://example.test/api/agent/turn", {
      method: "POST", body: JSON.stringify({ sessionId: "abc", userText: expected === 400 ? " " : "Orders?" }),
    }));
    expect(res.status).toBe(expected);
    expect(read).not.toHaveBeenCalled();
    expect(append).not.toHaveBeenCalled();
  });
});
