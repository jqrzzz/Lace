import { describe, expect, it } from "vitest";
import {
  applyRefunds, booksCsv, monthBoundaries, parseExpense, summarizeBooks,
  type BookOrder,
} from "./books-ledger";

const base = {
  id: "eb56f090-2501-42fe-82bd-92557eec4202",
  spent_on: "2026-01-10", amount: "10.09", category: "Labor", vendor: "  Studio ", memo: "Paid",
};
const today = "2026-01-31";
const order: BookOrder = {
  id: "o-1", order_number: "LL-1", created_at: "2026-01-05T12:00:00Z", status: "paid",
  total_cents: 5900, shipping_cents: 599, tax_cents: 401, currency: "USD",
};
const event = (amount: number, id = "re-1") => ({
  entity_id: order.id, metadata: { stripe_refund_id: id, amount_cents: amount, simulated: false },
});

describe("book entries", () => {
  it("keeps integer cents precise", () => {
    expect(parseExpense(base, today)).toMatchObject({ vendor: "Studio", amount_cents: 1009, voided_at: null });
    expect(parseExpense({ ...base, amount: "0.1" }, today).amount_cents).toBe(10);
  });

  it.each([
    { amount: "0.00" }, { amount: "0.009" }, { amount: "1e3" }, { amount: "-10" },
    { amount: "21474836.48" }, { vendor: " " }, { memo: "X".repeat(501) },
    { category: "bad" }, { spent_on: "2025-02-29" }, { spent_on: "2026-02-01" }, { id: "invalid" },
  ])("rejects invalid fields (%j)", (change) => {
    expect(() => parseExpense({ ...base, ...change }, today)).toThrow();
  });

  it("uses exclusive next-month bounds across years and leap days", () => {
    expect(monthBoundaries("2024-02").lastDay).toBe("2024-02-29");
    expect(monthBoundaries("2026-12").end).toBe("2027-01-01");
    expect(() => monthBoundaries("2026-13")).toThrow();
  });

  it("includes collected shipping once and removes tax and actual expenses", () => {
    const expense = parseExpense(base, today);
    const receipts = applyRefunds([order], []);
    const result = summarizeBooks(receipts, [expense, { ...expense, voided_at: today }]);
    expect(result).toMatchObject({
      grossCents: 5900, shippingCents: 599, taxCents: 401, refundsCents: 0,
      expensesCents: 1009, contributionCents: 4490, byCategory: { Labor: 1009 },
    });
  });

  it("deduplicates Stripe ids and ignores simulated events", () => {
    const fake = { entity_id: order.id, metadata: { amount_cents: 400, simulated: true } };
    const receipts = applyRefunds([{ ...order, tax_cents: 0 }], [
      event(1000), event(1000), event(500, "re-2"), fake,
    ]);
    expect(summarizeBooks(receipts, [])).toMatchObject({ refundsCents: 1500, contributionCents: 4400 });
  });

  it("avoids deducting tax twice on full refunds", () => {
    const receipts = applyRefunds([{ ...order, status: "refunded" }], [event(5900)]);
    expect(summarizeBooks(receipts, [])).toMatchObject({
      refundsCents: 5900, retainedTaxCents: 0, contributionCents: 0,
    });
  });

  it("does not estimate tax splits on partial refunds", () => {
    expect(summarizeBooks(applyRefunds([order], [event(100)]), [])).toMatchObject({
      refundsCents: 100, retainedTaxCents: null, contributionCents: null,
    });
  });

  it("withholds derived figures for missing, contradictory or malformed refund records", () => {
    for (const events of [null, [], [event(1)], [event(6000)], [event(5900), event(2)], [event(-1)]]) {
      const receipts = applyRefunds([{ ...order, status: "refunded" }], events);
      expect(summarizeBooks(receipts, [])).toMatchObject({ refundsCents: null, contributionCents: null });
    }
  });

  it("exports cents, neutralizes spreadsheet formulas and skips voided rows", () => {
    const payment = parseExpense({ ...base, vendor: '=SUM(1,2)', memo: '@memo "quoted"\nnext' }, today);
    const expenses = [payment, { ...payment, vendor: "Voided expense", voided_at: today }];
    const orders = applyRefunds([{ ...order, order_number: "  +1" }], []);
    const csv = booksCsv({
      orders, expenses, demo: true, month: "2026-01", excludedCurrencies: 0,
      summary: summarizeBooks(orders, expenses),
    });
    expect(csv).toContain("'=SUM(1,2)");
    expect(csv).toContain("'@memo \"\"quoted\"\" next");
    expect(csv).toContain("'  +1");
    expect(csv).toContain("10.09,-10.09");
    expect(csv).not.toContain("Voided expense");
    expect(csv.split("\r\n")).toHaveLength(4);
  });
});
