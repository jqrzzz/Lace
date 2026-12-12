import { describe, expect, it, vi } from "vitest";
import { getSalesReport, getWorkCounts } from "./overview";
import { dayLabel, salesCsv, salesTotals, validateDays } from "./sales-report";
import { MOCK_ORDERS } from "./mock";
import { getLaceDb } from "@/lib/db";

vi.mock("@/lib/db", () => ({ getLaceDb: vi.fn(() => null) }));

describe("store overview", () => {
  it("derives the demo report from the same orders as fulfillment", async () => {
    const data = await getSalesReport();
    expect(data).toHaveLength(14);
    expect(salesTotals(data)).toEqual({
      cents: MOCK_ORDERS.reduce((sum, o) => sum + o.total_cents, 0), orders: MOCK_ORDERS.length,
    });
    expect(salesTotals(data.slice(-7))).toEqual({ cents: 31800, orders: 5 });
    expect(dayLabel(data[13].day, true)).toBe("April 12, 2026");
    expect(await getWorkCounts()).toEqual({ approvals: 3, messages: 2, traveler: 0 });
  });

  it("preserves cents and the selected days in the report download", () => {
    expect(salesCsv([{ day: "2026-03-04", new_orders: 1, revenue_cents: 5499 }]))
      .toBe("Day,Orders placed,Sales (USD)\r\n2026-03-04,1,54.99\r\n");
  });

  it("distinguishes quiet days from truncated, malformed and duplicate days", async () => {
    const days = await getSalesReport();
    expect(validateDays(days).some(d => !d.new_orders)).toBe(true);
    expect(() => validateDays(days.slice(1))).toThrow();
    expect(() => validateDays([...days.slice(0, 13), days[12]])).toThrow();
    expect(() => validateDays([...days.slice(0, 13), { ...days[13], revenue_cents: -1 }])).toThrow();
    expect(() => validateDays([...days.slice(0, 13), { ...days[13], day: "2026-02-31" }])).toThrow();
  });

  it("never replaces failed database reads with sample figures", async () => {
    vi.mocked(getLaceDb).mockReturnValueOnce({
      from: () => ({ select: () => ({ order: () => ({ data: null, error: {} }) }) }),
    } as unknown as ReturnType<typeof getLaceDb>);
    await expect(getSalesReport()).rejects.toThrow();
  });
});
