import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/agent/turn/route";
import { createApproval } from "@/lib/agent/store";
import { canDraftWithVela, getInboxMessageWithContext, getInboxPage, INBOX_PAGE_SIZE, listInbox } from "./queries";

vi.mock("@/lib/admin-auth", () => ({
  getAdminActor: async () => ({ role: "owner" }),
  actorLabel: () => "Reviewer",
}));
vi.mock("@/lib/agent/store", () => ({
  getSession: async () => ({ channel: "console" }),
  appendMessage: async (message: unknown) => message,
  listMessagesStore: async () => [],
  createApproval: vi.fn(),
  listInboxStore: async () => [{ id: "demo" }],
}));

const contribution = { id: "private", tags: ["traveler", "story"], message: "Private story" };
const church = { id: "request", tags: ["church-request"], message: "Church needing veils" };
const ordinary = { id: "general", tags: [], message: "Product question" };
const calls: URLSearchParams[] = [];
const modelRequests: string[] = [];

beforeEach(() => {
  calls.length = modelRequests.length = 0;
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://lace.invalid");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test");
  vi.stubEnv("ANTHROPIC_API_KEY", "test");
  // Use the project's actual Supabase client to exercise PostgREST filters
  // and count headers. Both provider transports are intercepted locally.
  vi.stubGlobal("fetch", vi.fn(async (input: string, init: RequestInit) => {
    const url = new URL(input);
    if (url.host === "api.anthropic.com") {
      modelRequests.push(String(init.body));
      const content = modelRequests.length === 1
        ? [
            { type: "tool_use", id: "one", name: "list_inbox", input: {} },
            { type: "tool_use", id: "two", name: "draft_inbox_reply", input: { message_id: "private", reply: "Hi" } },
          ]
        : [{ type: "text", text: "Done" }];
      return Response.json({ content });
    }
    const params = url.searchParams;
    calls.push(params);
    const tags = params.get("tags");
    const travelerOnly = tags === "cs.{traveler}";
    const generalOnly = tags === "not.cs.{traveler}" && params.getAll("tags").includes("not.cs.{church-request}");
    const rows = travelerOnly ? [contribution] : generalOnly ? [ordinary] : [ordinary, contribution, church];
    const id = params.get("id");
    const data = id ? rows.filter((row) => id === "eq." + row.id) : rows;
    return new Response(init.method === "HEAD" ? null : JSON.stringify(data), {
      headers: { "Content-Range": travelerOnly ? "0-0/39" : "0-1/1500" },
    });
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("Traveler inbox", () => {
  it("reports exact counts independently of the visible page", async () => {
    const page = await getInboxPage(false, 1);
    expect(page).toMatchObject({ total: 1500, travelerCount: 39, demo: false });
    expect(page.messages).toHaveLength(3);
  });

  it("filters in the database before paginating", async () => {
    const page = await getInboxPage(true, 2);
    expect(page.messages).toEqual([contribution]);
    expect(page.total).toBe(39);
    expect(calls).toHaveLength(1);
    expect(calls[0].get("offset")).toBe(String(INBOX_PAGE_SIZE));
    expect(calls[0].get("limit")).toBe(String(INBOX_PAGE_SIZE));
  });

  it("leaves the Traveler queue empty without a database", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    expect(await getInboxPage(true, 1)).toMatchObject({ demo: true, messages: [], travelerCount: 0 });
  });

  it("keeps private messages separate from customer profiles and the general inbox", async () => {
    const detail = await getInboxMessageWithContext("private");
    expect(detail).toMatchObject({ ...contribution, customer: null });
    expect(calls).toHaveLength(1);
    expect(await listInbox("new")).toEqual([ordinary]);
    expect(calls[1].get("status")).toBe("eq.new");
  });

  it("keeps church requests in the private studio inbox only", async () => {
    expect(await getInboxMessageWithContext("request")).toMatchObject({ ...church, customer: null });
    expect(calls).toHaveLength(1);
    expect(await listInbox(undefined, "request", 8)).toEqual([]);
    expect(await canDraftWithVela("request")).toBe(false);
  });

  it("filters a selected message by ID in the database and still excludes Traveler notes", async () => {
    expect(await listInbox(undefined, "general", 8)).toEqual([ordinary]);
    expect(calls[0].get("id")).toBe("eq.general");
    expect(calls[0].has("status")).toBe(false);
    expect(calls[0].get("limit")).toBe("8");
    expect(await listInbox(undefined, "private", 8)).toEqual([]);
  });

  it("sends only ordinary messages to Vela and denies an explicit private draft by id", async () => {
    const response = await POST(new NextRequest("https://lace.test/api/agent/turn", {
      method: "POST", body: JSON.stringify({ sessionId: "s1", userText: "Check messages" }),
    }));
    expect(response.status).toBe(200);
    expect(modelRequests[1]).toContain(ordinary.message);
    expect(modelRequests[1]).not.toContain(contribution.message);
    expect(modelRequests[1]).not.toContain(church.message);
    expect(modelRequests[1]).toContain("unavailable for AI drafting");
    expect(createApproval).not.toHaveBeenCalled();
  });
});
