import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ChatPage from "./page";

const { actor, live, readBrief, sessions } = vi.hoisted(() => ({
  actor: vi.fn(), live: vi.fn(), readBrief: vi.fn(), sessions: vi.fn(),
}));
vi.mock("@/lib/admin-auth", () => ({ getAdminActorFromCookies: actor }));
vi.mock("@/lib/lace/queries", () => ({ isLiveData: live, listSessions: sessions }));
vi.mock("@/lib/lace/operations-brief", () => ({ getOperationsBrief: readBrief }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({}),
  redirect: (path: string) => { throw new Error(path); },
}));

const render = async () => renderToStaticMarkup(await ChatPage({ searchParams: Promise.resolve({}) }));
const data = {
  demo: false, asOf: "2026-10-10T15:10:00Z",
  shipping: { count: 1, oldest: [{ number: "LL-1", status: "paid", issues: ["Inventory hold"] }] },
  stock: { outOfStock: 2, low: 3, alerts: [] }, giving: null,
};

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "  ");
  vi.stubGlobal("fetch", vi.fn());
  actor.mockResolvedValue({ role: "staff" });
  live.mockReturnValue(true);
  sessions.mockResolvedValue([]);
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
    expect(html).toContain('href="/admin/shipping"');
    expect(html).toContain('href="/admin/orders/LL-1?status=to-ship"');
    expect(html).not.toMatch(/Ready to pack|Sample data|Send to Vela|New conversation|<form/);
    expect(readBrief).toHaveBeenCalledWith({ allowDemo: false });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("labels sample fixtures and omits fictional conversations", async () => {
    live.mockReturnValue(false);
    readBrief.mockResolvedValue({ ...data, demo: true });
    const html = await render();
    expect(html).toContain("Sample data");
    expect(html).toContain("deliveries recorded in this browser");
    expect(readBrief).toHaveBeenCalledWith({ allowDemo: true });
    expect(sessions).not.toHaveBeenCalled();
  });

  it.each([null, "viewer"])("blocks %s before loading any business data", async role => {
    actor.mockResolvedValue(role ? { role } : null);
    await expect(render()).rejects.toThrow(/admin-access-needed|login/);
    expect(sessions).not.toHaveBeenCalled();
    expect(readBrief).not.toHaveBeenCalled();
  });
});
