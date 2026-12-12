import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ApprovalRow } from "@/lib/lace/types";
import ApprovalsQueue from "./ApprovalsQueue";

const { context } = vi.hoisted(() => ({ context: vi.fn() }));
vi.mock("../AdminContext", () => ({ useAdminActor: context }));
vi.mock("@/components/ui/Toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));

function pending(role: "staff" | "owner" | "demo", overrides: Partial<ApprovalRow> = {}) {
  context.mockReturnValue({ actor: { role, id: role } });
  const row: ApprovalRow = {
    id: "approval", session_id: null, action_type: "refund_order", status: "pending",
    human_summary: "Misleading summary", risk: "normal", requested_by_label: "Vela",
    action_payload: { order_number: "LL-1", amount_cents: 235, reason: "Return" },
    created_at: new Date().toISOString(), expires_at: new Date(Date.now() + 60000).toISOString(),
    ...overrides,
  };
  return renderToStaticMarkup(createElement(ApprovalsQueue, {
    initialPending: [row], initialApproved: [], initialDenied: [],
  }));
}

describe("approval cards", () => {
  it("shows the actual refund amount and prevents staff approval even when the risk was mislabeled", () => {
    const html = pending("staff");
    expect(html).toContain("Only an owner");
    expect(html).toContain("Refund $2.35 on order LL-1");
    expect(html).not.toContain("Misleading summary");
    expect(html).toContain("disabled=");
    expect(pending("owner")).not.toContain("disabled=");
    expect(pending("staff", { action_type: "mark_order_shipped" })).not.toContain("disabled=");
  });

  it("distinguishes an invalid amount from a full refund and blocks unsupported effects", () => {
    const action = { order_number: "LL-1", reason: "Return" };
    const invalid = pending("owner", { action_payload: { ...action, amount_cents: null } });
    expect(invalid).toContain("Invalid refund amount");
    expect(invalid).toContain("disabled=");
    expect(pending("owner", { action_payload: action })).toContain("Full refund on order LL-1");
    expect(pending("owner", { action_type: "send_broadcast" })).toContain("unavailable");
  });

  it("keeps sample and expired decisions read-only", () => {
    expect(pending("demo")).not.toContain(">Approve<");
    expect(pending("owner", { expires_at: new Date(0).toISOString() })).not.toContain(">Approve<");
  });
});
