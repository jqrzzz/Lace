// The planner and Vela use the same rules. Keep purchase costs and names
// out of the report passed to tools even when they exist in the source.
export const WINDOW_DAYS = 28;
export const DEFAULT_LEAD = 14;
export const DEFAULT_SAFETY = 7;
export const MAX_LEAD = 90;
export const MAX_SAFETY = 30;
const REPORT_LIMIT = 10;

export interface RestockRow {
  sku: string;
  name: string;
  color: string;
  stock: number;
  threshold: number;
  sold: number;
  held: number;
  inbound: number;
}

export interface RestockSnapshot {
  demo: boolean;
  asOf: string;
  unmatchedHolds: number;
  items: RestockRow[];
}

function count(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) < 0) throw new Error("Invalid unit count.");
  return value as number;
}

export function planStock(
  data: RestockSnapshot,
  leadDays = DEFAULT_LEAD,
  safetyDays = DEFAULT_SAFETY,
) {
  if (count(leadDays) < 1 || leadDays > MAX_LEAD || count(safetyDays) > MAX_SAFETY) {
    throw new Error("Check the planning period.");
  }
  const seen = new Set<string>();
  const items = data.items.map(row => {
    if (typeof row.sku !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$/.test(row.sku) ||
        seen.has(row.sku.toLowerCase())) throw new Error("Check active SKUs.");
    seen.add(row.sku.toLowerCase());
    const demand = Math.ceil(count(count(row.sold) * (leadDays + safetyDays)) / WINDOW_DAYS);
    const target = Math.max(count(count(row.threshold) + 1), demand);
    const required = count(target + count(row.held));
    const available = count(count(row.stock) + count(row.inbound));
    return { ...row, target, demand, suggested: Math.max(0, required - available) };
  }).sort((a, b) => b.suggested - a.suggested || b.held - a.held ||
    a.stock - b.stock || a.sku.localeCompare(b.sku, "en"));

  return {
    demo: data.demo, asOf: data.asOf, windowDays: WINDOW_DAYS, leadDays, safetyDays,
    activeSkus: items.length,
    skusToOrder: items.filter(item => item.suggested > 0).length,
    suggestedUnits: items.reduce((sum, item) => count(sum + item.suggested), 0),
    unmatchedHolds: count(data.unmatchedHolds),
    items,
  };
}

export function restockReport(data: RestockSnapshot) {
  const { items, ...summary } = planStock(data);
  return {
    ...summary,
    items: items.slice(0, REPORT_LIMIT).map(({ sku, stock, threshold, sold, held, inbound, target, suggested }) =>
      ({ sku, stock, threshold, sold, held, inbound, target, suggested })),
    truncated: items.length > REPORT_LIMIT,
  };
}
