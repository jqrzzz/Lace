import { NextRequest } from "next/server";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { POST as askConcierge } from "@/app/api/concierge/turn/route";
import { POST } from "./route";

const { actor, session, append, history, approval, readBrief } = vi.hoisted(() => ({
  actor: vi.fn(), session: vi.fn(), append: vi.fn(), history: vi.fn(), approval: vi.fn(), readBrief: vi.fn(),
}));

vi.mock("@/lib/admin-auth", () => ({ getAdminActor: actor, actorLabel: () => "Studio" }));
vi.mock("@/lib/agent/store", () => ({
  getSession: session, appendMessage: append, listMessagesStore: history, createApproval: approval,
}));
vi.mock("@/lib/lace/operations-brief", () => ({ getOperationsBrief: readBrief }));

const ask = (operationsReview = false) => POST(new NextRequest("https://store.invalid/api/agent/turn", {
  method: "POST", body: JSON.stringify({ sessionId: "active", userText: "Which orders need packing?", operationsReview }),
}));
const useBrief = { type: "tool_use", id: "current", name: "operations_brief", input: {} };
const reply = { type: "text", text: "Review the shipping queue." };
const api = vi.fn();

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "test");
  actor.mockResolvedValue({ role: "staff" });
  session.mockResolvedValue({ channel: "console" });
  readBrief.mockResolvedValue({ demo: false, shipping: { count: 1, oldest: [{ number: "LL-1" }] } });
  history.mockResolvedValue([]);
  append.mockImplementation(async (message) => message);
  vi.stubGlobal("fetch", api);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe("Vela operations tool boundary", () => {
  it("reads only after staff sign-in and replays completed turns without stale results or orphaned tool IDs", async () => {
    history.mockResolvedValue([
      { role: "user", turn: 1, content: "Stock?" },
      { role: "tool", turn: 2, tool_name: "operations_brief", tool_output: { sku: "STALE" } },
      { role: "assistant", turn: 3, content: "Stock looks fine." },
    ]);
    api.mockResolvedValueOnce(Response.json({ content: [useBrief] }))
      .mockResolvedValueOnce(Response.json({ content: [reply] }));
    const response = await ask();
    expect(response.status).toBe(200);
    const start = JSON.parse(api.mock.calls[0][1].body);
    expect(start.messages).toEqual([
      { role: "user", content: "Stock?" },
      { role: "assistant", content: "Stock looks fine." },
      { role: "user", content: "Which orders need packing?" },
    ]);
    expect(start.tools).toContainEqual(expect.objectContaining({ name: "operations_brief" }));
    const after = JSON.parse(api.mock.calls[1][1].body);
    expect(after.messages.at(-1).content[0]).toMatchObject({
      type: "tool_result", tool_use_id: "current", content: expect.stringContaining("LL-1"),
    });
    expect(readBrief).toHaveBeenCalledExactlyOnceWith();
    expect(approval).not.toHaveBeenCalled();
  });

  it("keeps the review playbook read-only even if the model requests a change", async () => {
    api.mockResolvedValueOnce(Response.json({ content: [
      useBrief, { type: "tool_use", id: "write", name: "mark_order_shipped", input: { order_number: "LL-1" } },
    ] })).mockResolvedValueOnce(Response.json({ content: [reply] }));
    expect((await ask(true)).status).toBe(200);
    const start = JSON.parse(api.mock.calls[0][1].body);
    expect(start.tools).toEqual([expect.objectContaining({ name: "operations_brief" })]);
    expect(start.tool_choice).toMatchObject({ type: "tool", name: "operations_brief" });
    const followup = JSON.parse(api.mock.calls[1][1].body);
    expect(followup.tool_choice).toBeUndefined();
    expect(followup.messages.at(-1).content[1]).toMatchObject({ is_error: true, tool_use_id: "write" });
    expect(approval).not.toHaveBeenCalled();
    expect(readBrief).toHaveBeenCalledOnce();
  });

  it("rejects visitors and viewers before reading the session or invoking the model", async () => {
    actor.mockResolvedValueOnce(null).mockResolvedValueOnce({ role: "viewer" });
    expect((await ask()).status).toBe(401);
    expect((await ask()).status).toBe(403);
    expect(api).not.toHaveBeenCalled();
    expect(session).not.toHaveBeenCalled();
    expect(readBrief).not.toHaveBeenCalled();
  });

  it.each([undefined, "web", "email", "whatsapp"])("blocks %s sessions before reading or writing a transcript", async channel => {
    session.mockResolvedValue(channel ? { channel } : undefined);
    expect((await ask()).status).toBe(404);
    expect(api).not.toHaveBeenCalled();
    expect(history).not.toHaveBeenCalled();
    expect(append).not.toHaveBeenCalled();
    expect(readBrief).not.toHaveBeenCalled();
  });

  it("sends no business tools or private prompt to the public concierge and ignores unsolicited tool blocks", async () => {
    api.mockResolvedValueOnce(Response.json({ content: [useBrief] }));
    const response = await askConcierge(new NextRequest("https://store.invalid/api/concierge/turn", {
      method: "POST", body: JSON.stringify({ userText: "Which orders need packing?" }),
    }));
    expect(response.status).toBe(200);
    expect(api).toHaveBeenCalledOnce();
    const request = JSON.parse(api.mock.calls[0][1].body);
    expect(request.tools).toBeUndefined();
    expect(request.system).not.toContain("operations_brief");
    expect(readBrief).not.toHaveBeenCalled();
    expect(append).not.toHaveBeenCalled();
  });
});
