import { projectSale, type Costs } from "@/lib/lace/unit-costs";

export type MarginInput = {
  sku: string;
  retailCents: number;
  conflict: boolean;
  costs: Costs | null;
};

export type Scenario = { sku?: string; trialCents?: number };

export function canProject(row: MarginInput): row is MarginInput & { costs: Costs } {
  return !row.conflict && row.retailCents > 0 && row.costs !== null;
}

function result(retailCents: number, costs: Costs) {
  const sale = projectSale(retailCents, costs);
  return {
    retailCents, shippingCents: sale.shipping, contributionCents: sale.contribution,
    marginBps: Math.round(sale.margin * 10000), meetsGoal: sale.onTarget,
  };
}

// The input cards are visible only in the owner console. Return an explicit
// list of projected figures to integrations, never the underlying quote data.
export function contributions(inputs: MarginInput[], scenario: Scenario = {}) {
  const { trialCents, sku } = scenario;
  const selected = sku ? inputs.filter(row => row.sku.toUpperCase() === sku.toUpperCase()) : inputs;
  let missingCosts = 0, priceIssues = 0;
  const rows = selected.flatMap(row => {
    if (!canProject(row)) {
      if (row.conflict || row.retailCents < 1) priceIssues++;
      else missingCosts++;
      return [];
    }
    const current = result(row.retailCents, row.costs);
    const trial = trialCents === undefined ? null : result(trialCents, row.costs);
    return [{ sku: row.sku, current, trial,
      changeCents: trial ? trial.contributionCents - current.contributionCents : null }];
  });
  const amount = (row: typeof rows[number]) => (row.trial ?? row.current).contributionCents;
  rows.sort((a, b) => amount(b) - amount(a) || a.sku.localeCompare(b.sku, "en"));
  return {
    currency: "USD" as const, matchedSkus: selected.length, missingCosts, priceIssues,
    projectedSkus: rows.length, belowGoal: rows.filter(row => !(row.trial ?? row.current).meetsGoal).length,
    truncated: rows.length > 10, items: rows.slice(0, 10),
  };
}
