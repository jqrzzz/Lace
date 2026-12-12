export type SalesDay = { day: string; new_orders: number; revenue_cents: number };

const dayLength = 86_400_000;
export const reportLength = 14;

// A missing day is a failed report. The daily_metrics view supplies rows
// even on days without sales. Never substitute zero for unavailable data.
export function validateDays(rows: SalesDay[]) {
  if (rows.length !== reportLength) throw new Error("Incomplete sales report");
  for (const [i, row] of rows.entries()) {
    const time = Date.parse(row.day);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(row.day) || !Number.isFinite(time) ||
        new Date(time).toISOString().slice(0, 10) !== row.day ||
        (i && time - Date.parse(rows[i - 1].day) !== dayLength) ||
        ![row.new_orders, row.revenue_cents].every(n => Number.isSafeInteger(n) && n >= 0)) {
      throw new Error("Invalid sales data");
    }
  }
  return rows;
}

export function salesTotals(rows: SalesDay[]) {
  return rows.reduce((sum, d) => ({
    cents: sum.cents + d.revenue_cents,
    orders: sum.orders + d.new_orders,
  }), { cents: 0, orders: 0 });
}

export function salesCsv(rows: SalesDay[]) {
  return [
    "Day,Orders placed,Sales (USD)",
    ...rows.map(r => [r.day, r.new_orders, (r.revenue_cents / 100).toFixed(2)].join(",")),
  ].join("\r\n") + "\r\n";
}

export function dayLabel(day: string, full = false) {
  return new Date(day).toLocaleDateString("en-US", {
    timeZone: "UTC", month: full ? "long" : "short", day: "numeric",
    ...(full && { year: "numeric" }),
  });
}
