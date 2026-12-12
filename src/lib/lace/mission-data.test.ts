import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getMissionPage, getMissionTotals, MISSION_PAGE_SIZE } from "./mission-data";
import type { MissionGiftStatus } from "./types";

function rows(status: MissionGiftStatus, length: number, quantity: number) {
  return Array.from({ length }, (_, index) => ({
    id: `${status}-${index}`,
    status,
    quantity,
    recipient_id: status === "pending" ? null : "active",
    orders: { order_number: "LL-2026-1234", customer_name: "A. Buyer", customer_email: "test@example.com" },
  }));
}

const ledger = [
  ...rows("pending", 101, 2),
  ...rows("allocated", 22, 3),
  ...rows("shipped", 80, 4),
  ...rows("delivered", 1200, 5),
  { ...rows("delivered", 1, 3)[0], id: "retired", recipient_id: "inactive" },
  { ...rows("delivered", 1, 7)[0], id: "unlinked", recipient_id: null },
];

let cap = 1000;
let failure = "";
const requests: URLSearchParams[] = [];
beforeEach(() => {
  requests.length = 0;
  cap = 1000;
  failure = "";
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://lace.invalid");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test");

  // Exercise the real query builder, including counts and limits, against
  // an in-memory HTTP transport with a configurable PostgREST row cap.
  vi.stubGlobal("fetch", vi.fn(async (input: string, init: RequestInit) => {
    const url = new URL(input);
    const q = url.searchParams;
    requests.push(q);
    expect(new Headers(init.headers).get("prefer")).toContain("count=exact");
    const start = Number(q.get("offset"));
    const end = start + Math.min(cap, Number(q.get("limit")));
    const recipients = url.pathname.endsWith("mission_recipients");
    const filter = q.get("status");
    if (failure === "empty") {
      return Response.json([], { headers: { "Content-Range": "*/0" } });
    }
    const data = recipients
      ? [{ id: "active", community: "One", veils_gifted: 30000 }]
      : ledger.filter((g) => !filter || filter.includes(g.status));
    if (failure === "community" && recipients) {
      return Response.json({ message: "Unavailable" }, { status: 403 });
    }
    if (failure === "interrupted" && start > 0) {
      return Response.json([], { headers: { "Content-Range": `*/${data.length}` } });
    }
    const count = failure === "changed" && start > 0 ? data.length + 1 : data.length;
    return Response.json(data.slice(start, end), {
      headers: failure === "uncounted" ? {} : { "Content-Range": `${start}-${end - 1}/${count}` },
    });
  }));
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("mission totals and lists", () => {
  it("counts veil quantities across all records, including retired communities", async () => {
    const totals = await getMissionTotals();
    expect(totals).toMatchObject({
      demo: false, pending: 202, assigned: 386, delivered: 6010, committed: 6598,
      counts: { pending: 101, assigned: 102, delivered: 1202 },
    });
    expect(totals.byRecipient.get("active")).toBe(6000);
    expect(totals.byRecipient.get("inactive")).toBe(3);
    expect(requests.map((q) => q.get("offset"))).toEqual(["0", "1000"]);
    expect(requests.every((q) => q.get("order") === "id.asc")).toBe(true);
  });

  it("advances by the actual response size when the configured cap is smaller", async () => {
    cap = 200;
    const result = await getMissionPage("assigned", 2);
    expect(result.totals.committed).toBe(6598);
    expect(result.gifts).toHaveLength(MISSION_PAGE_SIZE);
    expect(result.gifts[0].orders?.order_number).toBe("LL-2026-1234");
    expect(result.pages).toBe(6);
    const query = requests.find((q) => q.has("status"))!;
    expect(query.get("status")).toBe("in.(allocated,shipped)");
    expect(query.get("offset")).toBe(String(MISSION_PAGE_SIZE));
    expect(query.get("order")).toBe("allocated_at.asc.nullslast,id.asc");
  });

  it("clamps stale page numbers after a gift changes lists", async () => {
    const pending = await getMissionPage("pending", 999);
    expect(pending.page).toBe(pending.pages);
    expect(pending.gifts).toHaveLength(1);
    const delivered = await getMissionPage("delivered", NaN);
    expect(delivered.page).toBe(1);
    expect(delivered.gifts).toHaveLength(MISSION_PAGE_SIZE);
    expect(requests.at(-1)?.get("order")).toBe("delivered_at.desc.nullslast,id.asc");
  });

  it("keeps sample totals consistent with demo deliveries and avoids network calls", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    const { totals, gifts } = await getMissionPage("delivered", 1);
    expect(totals.demo).toBe(true);
    expect(totals.delivered).toBeGreaterThan(0);
    expect(totals.committed).toBe(gifts.reduce((sum, gift) => sum + gift.quantity, 0));
    expect(requests).toHaveLength(0);
  });

  it("accepts an explicitly empty live database without importing sample gifts", async () => {
    failure = "empty";
    const result = await getMissionPage("pending", 99);
    expect(result).toMatchObject({
      totals: { committed: 0, delivered: 0, demo: false },
      gifts: [], communities: [], pages: 1, page: 1,
    });
  });

  it.each(["interrupted", "uncounted", "changed", "community"])(
    "rejects %s data instead of showing incomplete numbers", async (problem) => {
      failure = problem;
      await expect(getMissionPage("pending", 1)).rejects.toThrow(/mission/i);
    },
  );
});
