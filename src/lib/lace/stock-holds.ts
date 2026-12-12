import type { StockRow } from "./studio-stock";

export type HoldLine = {
  order_item_id: string;
  name: string;
  sku: string | null;
  variant_name: string | null;
  reason: "short_stock" | "unknown_sku" | "missing_sku";
  shortfall: number;
};
export type Hold = { id: string; order_number: string; inventory_issues: HoldLine[] };
export type Movement = {
  sku: string; previous_stock: number; new_stock: number;
  source: "opening" | "sale" | "receipt" | "allocation" | "adjustment";
  reference: string | null; created_at: string;
};

export function allocationPlan(lines: HoldLine[], rows: StockRow[], matches: Record<string, string>) {
  const needed = new Map<StockRow, number>();
  for (const line of lines) {
    const row = line.reason === "short_stock"
      ? rows.find(r => r.sku.toLowerCase() === line.sku?.toLowerCase())
      : rows.find(r => r.id === matches[line.order_item_id]);
    if (!row || !Number.isSafeInteger(line.shortfall) || line.shortfall < 1) return null;
    needed.set(row, (needed.get(row) ?? 0) + line.shortfall);
  }
  return Array.from(needed, ([row, units]) => ({ row, units, shortage: Math.max(0, units - row.stock) }));
}
