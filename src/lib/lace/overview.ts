import { getLaceDb } from "@/lib/db";
import { MOCK_APPROVALS, MOCK_INBOX, MOCK_ORDERS } from "./mock";
import { reportLength, validateDays, type SalesDay } from "./sales-report";

export async function getSalesReport() {
  const db = getLaceDb();
  if (db) {
    const result = await db.from("daily_metrics").select("day, new_orders, revenue_cents")
      .order("day", { ascending: true });
    if (result.error || !result.data) throw new Error("Could not load sales data");
    return validateDays(result.data as SalesDay[]);
  }
  const last = Date.parse(MOCK_ORDERS[0].created_at);
  return validateDays(Array.from({ length: reportLength }, (_, i) => {
    const day = new Date(last - (reportLength - 1 - i) * 86400000).toISOString().slice(0, 10);
    const orders = MOCK_ORDERS.filter(o => o.created_at.startsWith(day));
    return {
      day, new_orders: orders.length,
      revenue_cents: orders.reduce((total, o) =>
        ["paid", "processing", "shipped", "delivered"].includes(o.status)
          ? total + o.total_cents : total, 0),
    };
  }));
}

// Restrict private submissions to a count. No customer or contributor text
// needs to be transported to the dashboard.
export async function getWorkCounts() {
  const db = getLaceDb();
  if (!db) return {
    approvals: MOCK_APPROVALS.filter(a => a.status === "pending").length,
    messages: MOCK_INBOX.filter(m => m.status === "new").length,
    traveler: MOCK_INBOX.filter(m => m.status === "new" && m.tags?.includes("traveler")).length,
  };
  const counts = { head: true, count: "exact" } as const;
  const [approvals, messages, traveler] = await Promise.all([
    db.from("agent_approvals").select("id", counts).eq("status", "pending"),
    db.from("contact_messages").select("id", counts).eq("status", "new"),
    db.from("contact_messages").select("id", counts).eq("status", "new").contains("tags", ["traveler"]),
  ]);
  function read(result: { error: unknown; count: number | null }) {
    if (result.error || result.count === null) throw new Error("Could not count open work");
    return result.count;
  }
  return { approvals: read(approvals), messages: read(messages), traveler: read(traveler) };
}
