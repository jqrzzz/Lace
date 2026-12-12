import { describe, expect, it } from "vitest";
import { answerFor } from "./quick-answers";
import { proposalLabel, transcriptMessage } from "./session-view";

describe("Local questions", () => {
  it("recognizes private review questions only for owners and preserves write blocking", () => {
    expect(answerFor("Which SKU is most profitable?", true)).toEqual({ id: "review" });
    expect(answerFor("How many gifts in transit?", true)).toEqual({ id: "review" });
    expect(answerFor("Show production")).toEqual({ id: "help" });
    expect(answerFor("Change retail to $75", true)).toEqual({ id: "blocked" });
  });
  it.each([
    ["What needs packing?", "shipping"],
    ["Orders ready to ship?", "shipping"],
    ["What’s running low?", "stock"],
    ["Which colors are sold out?", "stock"],
    ["How many gifts need matching?", "giving"],
    ["Which veil should we reorder?", "demand"],
    ["How much should I order?", "demand"],
    ["Show the 28-day forecast", "demand"],
    ["Issue a refund on my order", "blocked"],
    ["Mark it shipped", "blocked"],
    ["Send an email to the community", "blocked"],
    ["Does this help my margins?", "help"],
    ["", "help"],
  ])("routes %s to %s", (question, id) => {
    expect(answerFor(question).id).toEqual(id);
  });

  it.each([
    ["How are sales?", "week"],
    ["Sales for the last 14 days", "fortnight"],
    ["Show today's sales", "day"],
    ["Revenue yesterday?", "yesterday"],
    ["How many orders were placed today?", "day"],
    ["Yesterday’s revenue", "yesterday"],
  ])("respects the date range in %s", (question, period) => {
    expect(answerFor(question)).toEqual({ id: "sales", period });
  });
});

describe("Session view", () => {
  it("requires a verified outcome before calling a proposal complete", () => {
    const review = { status: "approved" as const, executed_at: "2026-08-01", expires_at: "2026-08-02", execution_result: null };
    const now = Date.parse("2026-08-03");
    expect(proposalLabel(review, now)).toContain("unconfirmed");
    expect(proposalLabel({ ...review, executed_at: null, execution_result: { ok: false } }, now)).toContain("unconfirmed");
    expect(proposalLabel({ ...review, execution_result: { ok: true } }, now)).toBe("Completed");
    expect(proposalLabel({ ...review, status: "pending", executed_at: null }, now)).toBe("Expired");
  });

  it("removes private tool payloads before rendering an older chat", () => {
    const message = transcriptMessage({
      id: "1", session_id: "chat", turn: 1, role: "tool", created_at: "2026-08-01", tool_name: "list_customers",
      tool_input: { q: "secret" }, tool_output: { record: "secret" }, content: "secret",
    });
    expect(JSON.stringify(message)).not.toContain("secret");
    expect(message.tool_name).toBe("list_customers");
  });
});
