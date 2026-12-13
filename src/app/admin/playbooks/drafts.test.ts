import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { getPlaybook } from "@/lib/agent/playbooks";
import { draftFor, draftHref } from "./drafts";
import { startPlaybookSession } from "./start";
import ChatPage from "../chat/page";

const { actor, createSession, writeAudit, send } = vi.hoisted(() => ({
  actor: vi.fn(),
  createSession: vi.fn(),
  writeAudit: vi.fn(),
  send: vi.fn(),
}));

vi.mock("@/lib/admin-auth", () => ({
  getAdminActorFromCookies: actor,
  actorLabel: () => "Reviewer",
}));
vi.mock("@/lib/agent/store", () => ({ createSession, writeAudit }));
vi.mock("@/lib/lace/queries", () => ({ isLiveData: () => true }));
vi.mock("@/lib/admin-fetch", () => ({ adminFetchJSON: send }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));

describe("playbook review", () => {
  beforeEach(() => {
    actor.mockResolvedValue({ id: "staff", role: "staff" });
    vi.stubEnv("LACE_AI_PROVIDER", "anthropic");
    vi.stubEnv("ANTHROPIC_API_KEY", "test");
    vi.clearAllMocks();
  });
  afterEach(() => { vi.unstubAllEnvs(); });

  it("opens the selected prompt without creating a session or sending a turn", async () => {
    const href = new URL(draftHref("morning_triage"), "https://example.com");
    const page = await ChatPage({ searchParams: Promise.resolve(Object.fromEntries(href.searchParams)) });
    const html = renderToStaticMarkup(page);
    expect(html).toContain("Morning triage");
    expect(html).toContain("Run the morning triage");
    expect(html).toContain("Send to Vela");
    expect(createSession).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it("supports a text-only Traveler draft in the OpenAI console", async () => {
    vi.stubEnv("LACE_AI_PROVIDER", "openai");
    vi.stubEnv("OPENAI_API_KEY", "test");
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const html = renderToStaticMarkup(await ChatPage({ searchParams: Promise.resolve({ playbook: "traveler_partnership" }) }));
    expect(html).toContain("Traveler partnership invitation");
    expect(html).toContain("separate permission");
    expect(html).not.toContain("Preview only");
    expect(send).not.toHaveBeenCalled();
    expect(createSession).not.toHaveBeenCalled();
  });

  it.each(["sample_request", "bilingual_launch"])("opens %s as a manual, text-only draft", async playbook => {
    const plan = getPlaybook(playbook);
    expect(plan).toMatchObject({ allowedTools: [], trigger: { kind: "manual" } });
    expect(plan?.prompt).toContain("on the shoulders");
    expect(plan?.prompt).toContain("19 mm");
    expect(plan?.prompt).toContain(playbook === "sample_request" ? "free of names" : "city name on the keepsake card");
    expect(plan?.prompt).toContain(playbook === "sample_request" ? "two smooth eyelets" : "design preview");
    const html = renderToStaticMarkup(await ChatPage({ searchParams: Promise.resolve({ playbook }) }));
    expect(html).toContain(plan!.name);
    expect(send).not.toHaveBeenCalled();
    expect(createSession).not.toHaveBeenCalled();
  });

  it("rejects arbitrary or unavailable prompts", async () => {
    expect(draftFor(["morning_triage"])).toBeUndefined();
    expect(draftFor("abandoned_cart_sweep")).toBeUndefined();
    expect(await startPlaybookSession("user supplied prompt")).toBeNull();
    expect(createSession).not.toHaveBeenCalled();
  });

  it("limits operations drafts to the read-only brief and leaves sending to the reviewer", async () => {
    for (const id of ["operations_review", "gift_matching_report", "unshipped_sweep"]) {
      expect(draftFor(id)?.operationsReview).toBe(true);
    }
    const page = await ChatPage({ searchParams: Promise.resolve({ playbook: "operations_review" }) });
    expect(renderToStaticMarkup(page)).toContain("This first request can only read the operations brief.");
    expect(createSession).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it("leaves a draft editable when Vela is offline", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const page = await ChatPage({ searchParams: Promise.resolve({ playbook: "morning_triage" }) });
    expect(renderToStaticMarkup(page)).toContain("Preview only");
    expect(await startPlaybookSession("morning_triage")).toBeNull();
    expect(createSession).not.toHaveBeenCalled();
  });

  it.each([null, "viewer"])("requires staff access for %s", async (role) => {
    actor.mockResolvedValueOnce(role && { role });
    expect(await startPlaybookSession("morning_triage")).toBeNull();
    expect(createSession).not.toHaveBeenCalled();
  });

  it.each(["owner", "staff"])("starts a separate, empty session for %s", async (role) => {
    actor.mockResolvedValueOnce({ role });
    createSession.mockResolvedValueOnce({ id: "new-session" });
    expect(await startPlaybookSession("morning_triage")).toBe("new-session");
    expect(createSession).toHaveBeenCalledWith({
      title: "Playbook: Morning triage",
      actor_label: "Reviewer",
      channel: "console",
    });
    expect(writeAudit).toHaveBeenCalledWith(expect.objectContaining({
      action: "playbook.session_created",
      entity_id: "morning_triage",
    }));
    expect(send).not.toHaveBeenCalled();
  });
});
