import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ApprovalRow } from "@/lib/lace/types";
import { POST } from "./route";

const { actor, refund, ship } = vi.hoisted(() => ({ actor: vi.fn(), refund: vi.fn(), ship: vi.fn() }));
vi.mock("@/lib/admin-auth", () => ({ getAdminActor: actor, actorLabel: () => "Reviewer" }));
vi.mock("@/lib/agent/actions", () => ({ refundOrder: refund, markOrderShipped: ship }));

const id = "a7c515b0-464c-4d3a-8330-aa7255ad1449";
const reviewer = { id: "reviewer", role: "owner" };
const approved = { ok: true, effects: ["Confirmed"], sessionNote: "Confirmed" };
const refundPayload = { order_number: "LL-1", reason: "Wrong color" };
let row: ApprovalRow & { execution_result: { ok: boolean } | null };
const claims: URLSearchParams[] = [];
const audited: string[] = [];
const decide = (decision = "approved") => POST(new NextRequest("https://store.invalid/api/agent/approvals/decide", {
  method: "POST",
  body: JSON.stringify({ id, decision, role: "owner", amount_cents: 1 }),
}));

beforeEach(() => {
  claims.length = audited.length = 0;
  row = {
    id, session_id: null, action_type: "refund_order", risk: "normal", human_summary: "Review",
    status: "pending", requested_by_label: "Vela", action_payload: { ...refundPayload },
    created_at: new Date().toISOString(), expires_at: new Date(Date.now() + 60000).toISOString(),
    executed_at: null, execution_result: null,
  };
  actor.mockResolvedValue(reviewer);
  refund.mockResolvedValue(approved);
  ship.mockResolvedValue(approved);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://store.invalid");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test");

  // Use the real PostgREST builder. Apply its generated conditions atomically
  // to one in-memory row, including in the concurrent decision test.
  vi.stubGlobal("fetch", vi.fn(async (input: string, init: RequestInit) => {
    const url = new URL(input);
    const filters = url.searchParams;
    const patch = init.body && JSON.parse(String(init.body));
    if (url.pathname.endsWith("/audit_log") && init.method === "POST") {
      audited.push(patch.action);
      return new Response(null, { status: 201 });
    }
    if (!url.pathname.endsWith("/agent_approvals") || filters.get("id") !== "eq." + id) {
      throw new Error("Unexpected query");
    }
    if (init.method === "GET") {
      return Response.json([{ action_type: row.action_type, risk: row.risk }]);
    }
    if (patch.status) {
      claims.push(filters);
      const deadline = filters.get("expires_at")?.slice(3) ?? "";
      const prohibited = filters.get("action_type")?.slice("not.in.(".length, -1).split(",") ?? [];
      if (filters.get("status") !== "eq." + row.status || !(deadline < row.expires_at) ||
          (filters.get("executed_at") === "is.null" && row.executed_at) ||
          (filters.get("execution_result") === "is.null" && row.execution_result) ||
          filters.get("risk") === "neq." + row.risk || prohibited.includes(row.action_type)) {
        return Response.json([]);
      }
    }
    Object.assign(row, patch);
    return Response.json([row]);
  }));
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("approval decisions", () => {
  it.each([null, "viewer"])("rejects %s before reading the queue", async role => {
    actor.mockResolvedValue(role && { ...reviewer, role });
    expect((await decide()).status).toBe(role ? 403 : 401);
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each(["refund_order", "send_broadcast", "update_product_price", "mark_order_shipped"])(
    "prevents staff money approvals by action or label, including %s", async action => {
      actor.mockResolvedValue({ ...reviewer, role: "staff" });
      row.action_type = action;
      row.risk = action === "mark_order_shipped" ? "money" : "normal";
      expect((await decide()).status).toBe(403);
      expect(claims[0].get("risk")).toBe("neq.money");
      expect(claims[0].get("action_type")).toContain("refund_order");
      expect(row.status).toBe("pending");
      expect(refund).not.toHaveBeenCalled();
      expect(ship).not.toHaveBeenCalled();
      expect(audited).toEqual([]);
    },
  );

  it("allows staff to process ordinary actions and denies a replay", async () => {
    actor.mockResolvedValue({ ...reviewer, role: "staff" });
    row.action_type = "mark_order_shipped";
    expect((await decide()).status).toBe(200);
    expect((await decide("denied")).status).toBe(409);
    expect(ship).toHaveBeenCalledOnce();
    expect(row.status).toBe("approved");
  });

  it("uses one returned claim and one idempotency key even with two concurrent submissions", async () => {
    row.action_payload.amount_cents = 3350;
    const attempts = await Promise.all([decide(), decide()]);
    expect(attempts.map(r => r.status).sort()).toEqual([200, 409]);
    expect(refund).toHaveBeenCalledExactlyOnceWith(expect.anything(), {
      ...refundPayload, amount_cents: 3350, request_id: id,
    }, expect.objectContaining({ approvalId: id }));
    expect(row.executed_at).toEqual(expect.any(String));
    expect(row.execution_result).toEqual({ ok: true });
    expect(audited).toEqual(["approval.approved", "approval.executed"]);
    expect(claims[0].get("status")).toBe("eq.pending");
    expect(claims[0].get("expires_at")).toMatch(/^gt\./);
    expect(claims[0].get("executed_at")).toBe("is.null");
    expect(claims[0].get("execution_result")).toBe("is.null");
  });

  it("omits the amount only for an explicit full-refund proposal", async () => {
    expect((await decide()).status).toBe(200);
    expect(refund.mock.calls[0][1]).not.toHaveProperty("amount_cents");
    expect(refund.mock.calls[0][1].request_id).toBe(id);
  });

  it.each([null, "500", 0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, false])(
    "rejects an invalid stored amount %s without any refund", async amount => {
      row.action_payload.amount_cents = amount;
      const response = await decide();
      expect(response.status).toBe(422);
      expect((await response.json()).error).toContain("Invalid refund amount");
      expect(refund).not.toHaveBeenCalled();
      expect(row.executed_at).toBeNull();
      expect(audited).not.toContain("approval.executed");
    },
  );

  it("never executes expired or denied requests", async () => {
    row.expires_at = new Date(0).toISOString();
    expect((await decide()).status).toBe(409);
    row.expires_at = new Date(Date.now() + 60000).toISOString();
    expect((await decide("denied")).status).toBe(200);
    expect((await decide()).status).toBe(409);
    expect(audited).toEqual(["approval.denied"]);
    expect(refund).not.toHaveBeenCalled();
  });

  it("distinguishes a decision from a completed effect and does not repeat failures", async () => {
    refund.mockResolvedValue({ ok: false, error: "Check Stripe.", effects: ["Check Stripe."] });
    const response = await decide();
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({ ok: false, code: "APPROVAL_UNCONFIRMED" });
    expect(row.executed_at).toBeNull();
    expect(row.execution_result).toEqual({ ok: false });
    expect(audited).toEqual(["approval.approved", "approval.execution_failed"]);
    expect((await decide()).status).toBe(409);
    expect(refund).toHaveBeenCalledOnce();
  });
});
