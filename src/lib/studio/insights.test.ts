import { afterEach, expect, it, vi } from "vitest";
import { contributions, type MarginInput } from "./contribution";
import { marginInputs, workflow } from "./insights";
import { parseStudioDraft, starters } from "./follow-ups-shared";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/lib/db", () => ({ getLaceDb: () => ({ rpc }) }));
afterEach(() => { vi.resetAllMocks(); });

const card: MarginInput = {
  sku: "LL-01", conflict: false, retailCents: 7400,
  costs: { supply_cents: 1300, labor_cents: 800, packaging_cents: 150, postage_cents: 700,
    gift_cents: 1200, fixed_fee_cents: 30, fee_bps: 290, target_bps: 4300 },
};

it("compares a single order across the free shipping threshold after a matched gift and rounded fees", () => {
  const report = contributions([card, { ...card, sku: "LL-02" }], { sku: "ll-01", trialCents: 7500 });
  expect(report).toMatchObject({
    projectedSkus: 1, matchedSkus: 1, belowGoal: 1, items: [{
      sku: "LL-01", changeCents: -485,
      current: { retailCents: 7400, shippingCents: 599, contributionCents: 3587, meetsGoal: true },
      trial: { retailCents: 7500, shippingCents: 0, contributionCents: 3102, marginBps: 4136, meetsGoal: false },
    }],
  });
  expect(JSON.stringify(report)).not.toMatch(/costs|_cents|_bps/);
  expect(card.retailCents).toBe(7400);
});

it("counts missing and conflicting rows without inventing zero costs or silently truncating totals", () => {
  const report = contributions([
    ...Array.from({ length: 11 }, (_, index) => ({ ...card, sku: "L-" + index, retailCents: 7500 + index * 100 })),
    { ...card, sku: "Z", costs: null }, { ...card, sku: "Y", conflict: true }, { ...card, sku: "X", retailCents: 0 },
  ]);
  expect(report).toMatchObject({ matchedSkus: 14, projectedSkus: 11, truncated: true, missingCosts: 1, priceIssues: 2 });
  expect(report.items).toHaveLength(10);
  expect(report.items[0]).toMatchObject({ sku: "L-10", trial: null, changeCents: null });
  expect(contributions([card], { sku: "unknown" }).items).toEqual([]);
});

it("rejects duplicate SKUs, corrupt costs and incomplete stage counts", async () => {
  rpc.mockResolvedValueOnce({ data: [card, { ...card, sku: "ll-01" }] })
    .mockResolvedValueOnce({ data: [{ ...card, costs: { ...card.costs, gift_cents: -5 } }] })
    .mockResolvedValueOnce({ data: { gifts: { delivered: 10 } } });
  await expect(marginInputs(false)).rejects.toThrow();
  await expect(marginInputs(false)).rejects.toThrow();
  await expect(workflow(false)).rejects.toThrow();
});

it("accepts every private starter in the existing review flow", () => {
  for (const [topic, fields] of Object.entries(starters)) {
    expect(parseStudioDraft({ topic, ...fields, requestId: "proposal-" + topic })).toMatchObject({ topic, ...fields });
  }
});
