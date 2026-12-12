import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ChatPage from "./page";

const { actor, live, readBrief, sessions, messages, report, db, margins, stages } = vi.hoisted(() => ({
  margins: vi.fn(), stages: vi.fn(), actor: vi.fn(), live: vi.fn(), readBrief: vi.fn(), sessions: vi.fn(), messages: vi.fn(), report: vi.fn(), db: vi.fn(),
}));
vi.mock("@/lib/studio/insights", () => ({ marginInputs: margins, workflow: stages }));
vi.mock("@/lib/admin-auth", () => ({ getAdminActorFromCookies: actor }));
vi.mock("@/lib/lace/queries", () => ({ isLiveData: live, listSessions: sessions, listMessages: messages }));
vi.mock("@/lib/lace/replenishment-data", () => ({
  getRestockSnapshot: async () => null, getRestockPlan: async () => null,
}));
vi.mock("@/lib/lace/overview", () => ({ getSalesReport: report }));
vi.mock("@/lib/db", () => ({ getLaceDb: db }));
vi.mock("@/lib/lace/operations-brief", () => ({ getOperationsBrief: readBrief }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({}),
  redirect: (path: string) => { throw new Error(path); },
}));

const render = async (params: Record<string, string> = {}) => renderToStaticMarkup(await ChatPage({ searchParams: Promise.resolve(params) }));
const data = {
  demo: false, asOf: "2026-10-10T15:10:00Z",
  shipping: { count: 1, oldest: [{ number: "LL-1", status: "paid", issues: ["Inventory hold"] }] },
  stock: { outOfStock: 2, low: 3, alerts: [] }, giving: null,
};

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "  ");
  vi.stubEnv("OPENAI_API_KEY", "");
  vi.stubEnv("OPENAI_MODEL", "test-mini");
  vi.stubEnv("LACE_AI_PROVIDER", "");
  vi.stubGlobal("fetch", vi.fn());
  actor.mockResolvedValue({ role: "staff" });
  live.mockReturnValue(true);
  margins.mockResolvedValue([]);
  stages.mockResolvedValue({
    gifts: { pending: 3, allocated: 2, shipped: 4, delivered: 5 },
    runs: { sample: 1, approved: 0, cutting: 1, inspected: 0, cancelled: 0 },
  });
  report.mockResolvedValue(Array.from({ length: 14 }, (_, i) => ({ day: "2026-01-" + (i + 1).toString().padStart(2,"0"), new_orders: 1, revenue_cents: 1510 })));
  sessions.mockResolvedValue([]);
  messages.mockResolvedValue([]);
  readBrief.mockResolvedValue(data);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe("quick answers", () => {
  it("renders current records and direct links when AI is disconnected", async () => {
    const html = await render();
    expect(html).toContain("Store records");
    expect(html).toContain("5 SKUs");
    expect(html).toContain("Unavailable");
    expect(html).toContain("Inventory hold");
    expect(html).toContain("Ask a quick question");
    expect(html).toContain("$105.70 · 7 days");
    expect(html).not.toContain('href="/admin/connections"');
    expect(html).toContain('href="/admin/shipping"');
    expect(html).toContain('href="/admin/orders/LL-1?status=to-ship"');
    expect(html).not.toMatch(/Ready to pack|Sample data|Send to Vela|New conversation|<form/);
    expect(readBrief).toHaveBeenCalledWith({ allowDemo: false });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("keeps private review out of staff chat, even for an explicit URL", async () => {
    expect(await render({ quick: "review" })).not.toMatch(/SKU margins|production batches|Open Margins/i);
    expect(margins).not.toHaveBeenCalled();
    expect(stages).not.toHaveBeenCalled();
  });

  it("lets owners open an actionable private review with no model or missing price assumptions", async () => {
    actor.mockResolvedValue({ id: "owner", role: "owner" });
    const html = await render({ quick: "review" });
    expect(html).toContain("save a cost card");
    expect(html).toContain("9 still owed");
    expect(html).toContain("5 delivered");
    expect(html).toContain("/admin/follow-ups?topic=purchasing");
    expect(margins).toHaveBeenCalledWith(false);
    expect(stages).toHaveBeenCalledWith(false);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("opens the weekly sales answer without creating an AI conversation", async () => {
    const html = await render({ quick: "sales" });
    expect(html).toContain("Sales overview");
    expect(html).not.toContain("Inventory hold");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("labels sample fixtures and omits fictional conversations", async () => {
    live.mockReturnValue(false);
    readBrief.mockResolvedValue({ ...data, demo: true });
    const html = await render();
    expect(html).toContain("Sample data");
    expect(html).toContain('href="/admin/connections"');
    expect(html).toContain("deliveries recorded in this browser");
    expect(readBrief).toHaveBeenCalledWith({ allowDemo: true });
    expect(sessions).not.toHaveBeenCalled();
  });

  it.each([null, "viewer"])("blocks %s before loading any business data", async role => {
    actor.mockResolvedValue(role ? { role } : null);
    await expect(render()).rejects.toThrow(/admin-access-needed|login/);
    expect(sessions).not.toHaveBeenCalled();
    expect(readBrief).not.toHaveBeenCalled();
    expect(report).not.toHaveBeenCalled();
  });
  it("keeps packing available if sales are unavailable", async () => {
    report.mockRejectedValue(new Error("unavailable"));
    const html = await render();
    expect(html).toContain("Inventory hold");
    expect(html).not.toContain("$0.00");
  });

  it("never substitutes sample data for a live connection", async () => {
    readBrief.mockResolvedValue({ ...data, demo: true });
    await expect(render()).rejects.toThrow("source");
  });

  it("opens an unsent draft in an empty chat even with active history", async () => {
    vi.stubEnv("OPENAI_API_KEY", "secret-test-key");
    actor.mockResolvedValue({ role: "owner" });
    sessions.mockResolvedValue([{ id: "last", channel: "console" }]);
    const html = await render({ prefill: "Please draft a reply for review." });
    expect(html).toContain("Please draft a reply for review.");
    expect(html).toContain("Nothing has been sent.");
    expect(html).toContain("OpenAI");
    expect(html).toContain("test-mini");
    expect(html).toContain('href="/admin/connections"');
    expect(html).not.toContain("secret-test-key");
    expect(messages).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("declines oversized drafts and draft links targeting other sessions", async () => {
    expect(await render({ prefill: "x".repeat(4001) })).toContain("unavailable");
    expect(await render({ prefill: "hello", session: "secret" })).toContain("unavailable");
    expect(messages).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("does not load visitor messages into a studio conversation", async () => {
    sessions.mockResolvedValue([{ id: "visitor", channel: "web" }]);
    expect(await render({ session: "visitor" })).toContain("unavailable");
    expect(messages).not.toHaveBeenCalled();
    expect(db).not.toHaveBeenCalled();
  });

  it("identifies tool sources and reads current proposal state separately", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "example-key");
    sessions.mockResolvedValue([{ id: "session", title: "A check", channel: "console" }]);
    messages.mockResolvedValue([
      { id: "1", role: "tool", tool_name: "restock_plan", tool_output: { secret: "private-output" } },
      { id: "2", role: "assistant", tool_name: "refund_order", approval_id: "request", content: "Proposed refund" },
    ]);
    const eq = vi.fn().mockResolvedValue({ data: [{ id: "request", status: "denied" }] });
    db.mockReturnValue({ from: () => ({ select: () => ({ eq }) }) });
    const html = await render({ session: "session" });
    expect(eq).toHaveBeenCalledWith("session_id", "session");
    expect(html).toContain("Anthropic");
    expect(html).toContain('href="/admin/replenishment"');
    expect(html).toContain("Denied");
    expect(html).not.toMatch(/private-output|awaiting approval/);
  });
});
