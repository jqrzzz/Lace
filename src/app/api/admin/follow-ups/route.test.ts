import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { parseStudioDraft, queueStudioDraft, readFollowUps, StudioDraftConflict } from "@/lib/studio/follow-ups";
import { parseDecision, type StudioDraft } from "@/lib/studio/follow-ups-shared";
import { applySample, parseSampleRows, sampleTasks } from "@/lib/studio/follow-ups-demo";
import Page from "@/app/admin/follow-ups/page";
import { PATCH, POST } from "./route";

const { actor, rpc, from, db, configured } = vi.hoisted(() => ({
  actor: vi.fn(), rpc: vi.fn(), from: vi.fn(), db: vi.fn(), configured: vi.fn(),
}));
vi.mock("@/lib/admin-auth", () => ({ getAdminActor: actor, getAdminActorFromCookies: actor }));
vi.mock("@/lib/db", () => ({ isLaceDbConfigured: configured, getLaceDb: db }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({}), redirect: (path: string) => { throw new Error(path); },
}));

const ownerId = "11111111-1111-4111-8111-111111111111";
const keyId = "22222222-2222-4222-8222-222222222222";
const id = "33333333-3333-4333-8333-333333333333";
const input: StudioDraft = {
  requestId: "example_1", topic: "partner", title: "Review the parish invitation",
  details: "Check the suggested date.", dueOn: "2028-02-29",
};
const req = (body: unknown) => new NextRequest("https://local.test/api/admin/follow-ups", {
  method: "POST", body: JSON.stringify(body),
});

beforeEach(() => {
  vi.resetAllMocks();
  configured.mockReturnValue(true);
  actor.mockResolvedValue({ role: "owner", id: ownerId });
  db.mockReturnValue({ rpc, from });
  rpc.mockResolvedValue({ data: { id, duplicate: false } });
});

describe("plain text suggestions", () => {
  it.each([
    { requestId: "x" }, { requestId: "bad id with spaces" }, { title: "  ab  " },
    { title: "a".repeat(101) }, { title: "Hello\nworld" }, { details: "" }, { details: 120 },
    { details: "x".repeat(1001) }, { details: "x\u0000y" }, { details: "abc\u202Edef" },
    { dueOn: "2027-02-29" }, { dueOn: "2026-02" }, { dueOn: true }, { topic: "__proto__" },
    { status: "todo" }, { ownerId }, { keyId }, { action: "send" },
  ])("rejects invalid or additional fields %j", async bad => {
    expect(parseStudioDraft({ ...input, ...bad })).toBeNull();
    expect((await POST(req({ ...input, ...bad }))).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });
  it("trims the text, normalizes newlines and accepts a missing deadline", () => {
    expect(parseStudioDraft({ ...input, details: "  Hello\r\nthere  ", dueOn: undefined }))
      .toEqual({ ...input, details: "Hello\nthere", dueOn: null });
  });
  it("passes identity independently of the suggestion and only returns the receipt", async () => {
    rpc.mockResolvedValue({ data: { id, duplicate: true, status: "done", details: "Sensitive" } });
    expect(await queueStudioDraft({ ownerId, keyId, input })).toEqual({ id, duplicate: true });
    expect(rpc).toHaveBeenCalledWith("add_studio_follow_up", { p_owner: ownerId, p_key: keyId, p_draft: input });
    expect(from).not.toHaveBeenCalled();
  });
  it("separates idempotency collisions from unavailable storage and masks errors", async () => {
    rpc.mockResolvedValueOnce({ error: { code: "LC409", message: "Sensitive" } })
      .mockRejectedValueOnce(new Error("Sensitive"));
    await expect(queueStudioDraft({ ownerId, keyId, input })).rejects.toBeInstanceOf(StudioDraftConflict);
    await expect(queueStudioDraft({ ownerId, keyId, input })).rejects.toThrow("Couldn’t confirm the draft.");
    await expect(queueStudioDraft({ ownerId, keyId: "", input })).rejects.toThrow("Couldn’t confirm the draft.");
    expect(rpc).toHaveBeenCalledTimes(2);
  });
});

describe("owner-only work list", () => {
  it.each([
    [null,401], [{ role: "staff" },403], [{ role: "viewer" },403], [{ role: "owner", id: "demo" },403],
  ] as const)("denies %j before database access", async (user, status) => {
    actor.mockResolvedValue(user);
    expect(await readFollowUps()).toBeNull();
    expect((await POST(req(input))).status).toBe(status);
    expect((await PATCH(req({ id, revision: 1, next: "todo" }))).status).toBe(status);
    expect(db).not.toHaveBeenCalled();
  });
  it("assigns manual entries to the authenticated owner and sends the observed revision", async () => {
    expect((await POST(req(input))).status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("add_studio_follow_up", { p_owner: ownerId, p_key: null, p_draft: input });
    expect((await PATCH(req({ id, revision: 2, next: "done" }))).status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("decide_studio_follow_up", { p_owner: ownerId, p_id: id, p_revision: 2, p_next: "done" });
    expect(revalidatePath).toHaveBeenCalledWith("/admin/follow-ups");
  });
  it("rejects invalid decisions and surfaces stale changes", async () => {
    expect(parseDecision({ id, next: "todo", revision: 3 })).toBeNull();
    expect((await PATCH(req({ id, next: "done", revision: 1, ownerId }))).status).toBe(400);
    expect((await PATCH(req({ id, next: "send", revision: 1 }))).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
    rpc.mockResolvedValue({ error: { code: "LC409" } });
    expect((await PATCH(req({ id, next: "todo", revision: 1 }))).status).toBe(409);
  });
  it("keeps untrusted suggestions inert and reads only this owner’s rows", async () => {
    const [example] = sampleTasks("2028-02-29");
    const row = { ...example, details: "<script>unsafe</script> https://bad.example" };
    const eq = vi.fn().mockReturnThis();
    from.mockImplementation(() => ({
      select() { return this; }, eq, in() { return this; }, order() { return this; },
      range: () => ({ data: [row], count: 1 }), limit: () => ({ data: [], count: 0 }),
    }));
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
    expect(eq).toHaveBeenCalledWith("owner_id", ownerId);
    expect(eq).toHaveBeenCalledTimes(2);
    expect(html).toContain("&lt;script&gt;unsafe&lt;/script&gt;");
    expect(html).not.toContain('href="https://bad.example');
    expect(html).not.toContain("ChatGPT sample");
  });
  it("rejects a partial live response without falling back to sample data", async () => {
    from.mockImplementation(() => ({
      select() { return this; }, eq() { return this; }, in() { return this; }, order() { return this; },
      range: () => ({ data: [], count: 1 }),
    }));
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }));
    expect(html).toContain("Follow-ups unavailable");
    expect(html).not.toContain("ChatGPT sample");
  });
  it("opens the deep-linked task form and exercises the offline status flow", async () => {
    configured.mockReturnValue(false);
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({ topic: "stock" }) }));
    expect(html).toContain("Save task");
    const rows = sampleTasks("2028-02-29");
    const task = rows[0];
    expect(() => applySample(rows, { id: task.id, next: "done", revision: 1 })).toThrow();
    const accepted = applySample(rows, { id: task.id, next: "todo", revision: 1 });
    expect(() => applySample(accepted, { id: task.id, next: "dismissed", revision: 1 })).toThrow();
    const completed = applySample(accepted, { id: task.id, next: "done", revision: 2 });
    expect(parseSampleRows(JSON.stringify(completed), rows)[0].status).toBe("done");
    expect(parseSampleRows("bad", rows)).toEqual(rows);
    expect(db).not.toHaveBeenCalled();
  });
});
