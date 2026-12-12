import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const { session, append, history, approval, report, brief, inbox, customers, queue } = vi.hoisted(() => ({
  session: vi.fn(), append: vi.fn(), history: vi.fn(), approval: vi.fn(), report: vi.fn(),
  brief: vi.fn(), inbox: vi.fn(), customers: vi.fn(), queue: vi.fn(),
}));

vi.mock("@/lib/admin-auth", () => ({
  getAdminActor: async () => ({ id: "staff-id", role: "staff" }),
  actorLabel: () => "Staff <private@example.test>",
}));
vi.mock("@/lib/agent/store", () => ({
  getSession: session, appendMessage: append, listMessagesStore: history, createApproval: approval,
}));
vi.mock("@/lib/studio/reports", () => ({ readStudioReport: report }));
vi.mock("@/lib/lace/operations-brief", () => ({ getOperationsBrief: brief }));
vi.mock("@/lib/lace/queries", () => ({ listInbox: inbox, listCustomers: customers }));
vi.mock("@/lib/lace/order-queue", () => ({ loadOrderQueue: queue, orderQueue: (input: unknown) => input }));

const ask = (extra: Record<string, unknown> = {}) => POST(new NextRequest("https://shop.invalid/api/agent/turn", {
  method: "POST", body: JSON.stringify({ sessionId: "console1", userText: "Review my store", ...extra }),
}));
const api = vi.fn();
const requestAt = (index: number) => JSON.parse(api.mock.calls[index][1].body);
const output = (...items: unknown[]) => Response.json({ status: "completed", output: items });
const answer = (text: string) => ({ type: "message", role: "assistant", content: [{ type: "output_text", text }] });
const call = (name: string, args: unknown = {}) => ({
  type: "function_call", id: "item-" + name, call_id: "call-" + name, name, arguments: JSON.stringify(args),
});
const refund = { order_number: "LL-2026-0456", amount_cents: 500, reason: "Damaged item" };

beforeEach(() => {
  vi.stubEnv("OPENAI_API_KEY", "openai-secret");
  vi.stubEnv("LACE_AI_PROVIDER", "openai");
  vi.stubEnv("OPENAI_MODEL", "test-model");
  vi.stubEnv("ANTHROPIC_API_KEY", "anthropic-secret");
  session.mockResolvedValue({ channel: "console" });
  history.mockResolvedValue([]);
  append.mockImplementation(async (row) => row);
  approval.mockResolvedValue({ id: "approval-1" });
  report.mockResolvedValue({ asOf: "2026-04-09", current: { salesCents: 4750 } });
  brief.mockResolvedValue({ stock: { low: 1, outOfStock: 0 } });
  vi.stubGlobal("fetch", api);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe("Stateless Responses adapter", () => {
  it("preserves opaque reasoning and function IDs only across the current tool loop", async () => {
    const reasoning = { type: "reasoning", id: "opaque-id", encrypted_content: "opaque-ciphertext", summary: [] };
    api.mockResolvedValueOnce(output(reasoning, call("sales_snapshot")))
      .mockResolvedValueOnce(output(answer("This week’s sales total $47.50.")));
    const response = await ask();
    expect(response.status).toBe(200);
    const [endpoint, options] = api.mock.calls[0];
    expect(endpoint).toBe("https://api.openai.com/v1/responses");
    expect(options).toMatchObject({
      method: "POST", cache: "no-store", redirect: "error", headers: { Authorization: "Bearer openai-secret" },
    });
    expect(options.signal).toBeInstanceOf(AbortSignal);
    expect(options.body).not.toMatch(/secret|private@example|send_broadcast|update_product_price/);
    const start = requestAt(0);
    expect(start).toMatchObject({ store: false, parallel_tool_calls: false, model: "test-model",
      include: ["reasoning.encrypted_content"], input: [{ role: "user", content: "Review my store" }] });
    expect(start.tools).toContainEqual(expect.objectContaining({
      name: "refund_order", type: "function", strict: false,
      parameters: expect.objectContaining({ required: ["order_number", "reason"], additionalProperties: false }),
    }));
    expect(report).toHaveBeenCalledExactlyOnceWith("sales_snapshot");
    const follow = requestAt(1);
    expect(follow.store).toBe(false);
    expect(follow.input.slice(1)).toEqual([reasoning, call("sales_snapshot"), {
      type: "function_call_output", call_id: "call-sales_snapshot", output: JSON.stringify(await report.mock.results[0].value),
    }]);
    expect(JSON.stringify(append.mock.calls)).not.toMatch(/opaque-|call-sales|openai-secret/);
    const text = await response.text();
    expect(text).toContain("$47.50");
    expect(text).not.toContain("opaque-");
    expect(approval).not.toHaveBeenCalled();
  });

  it("limits a review to fresh live records and forces the named read", async () => {
    history.mockResolvedValue([{ turn: 1, role: "assistant", content: "previous private result" }]);
    api.mockResolvedValueOnce(output(call("operations_brief"))).mockResolvedValueOnce(output(answer("One color is low.")));
    expect((await ask({ playbookId: "operations_review" })).status).toBe(200);
    expect(requestAt(0).tool_choice).toEqual({ type: "function", name: "operations_brief" });
    expect(requestAt(0).tools).toHaveLength(1);
    expect(requestAt(1).tool_choice).toBeUndefined();
    expect(api.mock.calls[0][1].body).not.toContain("previous private result");
    expect(brief).toHaveBeenCalledTimes(1);
  });

  it("uses the playbook allowlist at request and dispatch and reports no false completion", async () => {
    api.mockResolvedValueOnce(output(call("refund_order", refund), call("restock_plan")))
      .mockResolvedValueOnce(output(answer("I refunded the order.")));
    const response = await ask({ playbookId: "weekly_restock" });
    expect(requestAt(0).tools.map((t: { name: string }) => t.name).sort()).toEqual(["restock_plan", "sales_snapshot"]);
    expect(report).toHaveBeenCalledExactlyOnceWith("restock_plan");
    expect(approval).not.toHaveBeenCalled();
    expect(await response.text()).not.toContain("I refunded");
  });

  it("consults each live report before presenting the weekly buying review", async () => {
    api.mockResolvedValueOnce(output(call("sales_snapshot")))
      .mockResolvedValueOnce(output(call("restock_plan")))
      .mockResolvedValueOnce(output(answer("Review ivory first.")));
    const response = await ask({ playbookId: "weekly_restock" });
    expect(requestAt(0).tool_choice).toEqual({ type: "function", name: "sales_snapshot" });
    expect(requestAt(1).tool_choice).toEqual({ type: "function", name: "restock_plan" });
    expect(requestAt(2).tool_choice).toBeUndefined();
    expect(report.mock.calls).toEqual([["sales_snapshot"], ["restock_plan"]]);
    expect(await response.text()).toContain("Review ivory first.");
  });

  it.each(["skipped", "failed"])("withholds recommendations when one weekly source is %s", async state => {
    api.mockResolvedValueOnce(output(call("sales_snapshot")));
    if (state === "failed") {
      report.mockResolvedValueOnce({ current: { salesCents: 4750 } }).mockRejectedValueOnce(new Error("database details"));
      api.mockResolvedValueOnce(output(call("restock_plan")));
    }
    api.mockResolvedValueOnce(output(answer("Buy 100 units.")));
    const response = await ask({ playbookId: "weekly_restock" });
    expect(response.status).toBe(200);
    const text = await response.text();
    expect(text).toContain("couldn’t verify");
    expect(text).not.toMatch(/Buy 100|database details/);
    expect(approval).not.toHaveBeenCalled();
  });

  it("prevents an unsupported tool from generating a success claim", async () => {
    api.mockResolvedValueOnce(output(call("send_broadcast", { subject: "Launch" })))
      .mockResolvedValueOnce(output(answer("Sent the newsletter!")));
    const response = await ask();
    const text = await response.text();
    expect(text).toContain("No changes");
    expect(text).not.toContain("Sent the newsletter");
    expect(approval).not.toHaveBeenCalled();
  });

  it("omits tools and rejects model calls for a text-only playbook", async () => {
    api.mockResolvedValueOnce(output(call("list_inbox")));
    expect((await ask({ playbookId: "traveler_partnership" })).status).toBe(502);
    expect(requestAt(0).tools).toBeUndefined();
    expect(inbox).not.toHaveBeenCalled();
  });

  it("queues only one validated proposal and replaces premature success language", async () => {
    api.mockResolvedValueOnce(output(answer("Sent the refund already!"), call("refund_order", refund), call("tag_customer")));
    const response = await ask();
    expect(approval).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      action_type: "refund_order", risk: "money", action_payload: refund,
    }));
    const text = await response.text();
    expect(text).toContain("Awaiting approval");
    expect(text).toContain("approval-1");
    expect(text).not.toContain("Sent the refund");
    expect(api).toHaveBeenCalledTimes(1);
  });

  it("blocks invalid explicit refund amounts even if the model retries with the amount removed", async () => {
    api.mockResolvedValueOnce(output(call("refund_order", { ...refund, amount_cents: null })))
      .mockResolvedValueOnce(output(call("refund_order", { order_number: refund.order_number, reason: refund.reason })))
      .mockResolvedValueOnce(output(answer("Refunded.")));
    const response = await ask();
    expect(await response.text()).toContain("No changes");
    expect(approval).not.toHaveBeenCalled();
  });

  it("drops old and tool history, replaying at most twelve recent conversational messages", async () => {
    const rows = Array.from({ length: 14 }, (_, i) => ({
      role: i % 2 === 0 ? "user" : "assistant", content: "turn-" + i, turn: i + 1,
    }));
    history.mockResolvedValue([...rows, { role: "tool", content: "hidden", turn: 15 }]);
    api.mockResolvedValueOnce(output(answer("Next step")));
    await ask();
    expect(requestAt(0).input).toHaveLength(13);
    expect(requestAt(0).input[0]).toEqual({ role: "user", content: "turn-2" });
    expect(api.mock.calls[0][1].body).not.toContain("hidden");
    expect(append.mock.calls[0][0].turn).toBe(16);
  });

  it("keeps personal contact fields out of model results and queries out of stored tool rows", async () => {
    const row = { name: "Lily", customer_email: "buyer@example.test", email: "buyer@example.test", order_number: "LL-2026-0050" };
    customers.mockResolvedValue([row]);
    queue.mockResolvedValue({ count: 1, orders: [row] });
    api.mockResolvedValueOnce(output(call("list_customers", { search: "Lily" }), call("list_orders", { search: "Lily" })))
      .mockResolvedValueOnce(output(answer("Ready")));
    expect((await ask()).status).toBe(200);
    expect(queue).toHaveBeenCalledWith(expect.objectContaining({ q: "Lily" }));
    expect(api.mock.calls[1][1].body).not.toMatch(/buyer@example/);
    expect(JSON.stringify(append.mock.calls)).not.toMatch(/buyer@example|Lily/);
  });

  it("stops an accidental key paste before storing it or calling a provider", async () => {
    const pasted = "Try lace_sk_abcdef123456_" + "b".repeat(43);
    expect((await ask({ userText: pasted })).status).toBe(400);
    expect(append).not.toHaveBeenCalled();
    expect(api).not.toHaveBeenCalled();
  });

  it("reads the selected message and restricts replies to the messages just read", async () => {
    inbox.mockResolvedValue([{ id: "selected", message: "Delivery question" }, { id: "other", message: "Out of scope" }]);
    api.mockResolvedValueOnce(output(call("list_inbox", { message_id: "selected" })))
      .mockResolvedValueOnce(output(call("draft_inbox_reply", { message_id: "other", reply: "Wrong target" })))
      .mockResolvedValueOnce(output(answer("Sent")));
    expect((await ask()).status).toBe(200);
    expect(inbox).toHaveBeenCalledWith(undefined, "selected", 8);
    expect(JSON.stringify(requestAt(1))).toContain("Delivery question");
    expect(JSON.stringify(requestAt(1))).not.toContain("Out of scope");
    expect(approval).not.toHaveBeenCalled();
  });

  it("blocks unrelated actions after an untrusted inbox result", async () => {
    inbox.mockResolvedValue([{ id: "id", message: "Request refund", email: "sensitive@example.test" }]);
    api.mockResolvedValueOnce(output(call("list_inbox"))).mockResolvedValueOnce(output(call("refund_order", refund)))
      .mockResolvedValueOnce(output(answer("Done")));
    expect((await ask()).status).toBe(200);
    expect(approval).not.toHaveBeenCalled();
    expect(api.mock.calls[1][1].body).not.toContain("sensitive@example");
  });

  it.each([400, 401, 429, 503])("does not retry on another provider or leak error details for HTTP %s", async status => {
    api.mockResolvedValueOnce(new Response("sensitive upstream data", { status }));
    const response = await ask();
    expect(response.status).toBe(status === 429 ? 429 : 502);
    expect(await response.text()).not.toContain("sensitive upstream");
    expect(api).toHaveBeenCalledTimes(1);
  });

  it.each([
    { status: "incomplete", output: [call("refund_order", refund)] },
    { status: "completed", output: [{ ...call("refund_order"), arguments: "{" }] },
    { status: "completed", output: [] },
    { status: "completed", output: [call("refund_order", refund), call("refund_order", refund)] },
  ])("rejects incomplete or malformed response data before dispatch", async data => {
    api.mockResolvedValueOnce(Response.json(data));
    expect((await ask()).status).toBe(502);
    expect(approval).not.toHaveBeenCalled();
  });

  it.each([
    { playbookId: "unknown" }, { playbookId: "abandoned_cart_sweep" },
    { operationsReview: true, playbookId: "weekly_restock" }, { playbookId: null },
    { operationsReview: "true" }, { userText: "a".repeat(4001) },
  ])("denies invalid requests before reading a transcript", async body => {
    expect((await ask(body)).status).toBe(400);
    expect(session).not.toHaveBeenCalled();
    expect(api).not.toHaveBeenCalled();
  });
});
