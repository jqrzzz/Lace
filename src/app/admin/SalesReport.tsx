"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { formatCentsExact } from "@/lib/format";
import { dayLabel, salesCsv, salesTotals, type SalesDay } from "@/lib/lace/sales-report";
import styles from "./Overview.module.css";

export default function SalesReport({ days, demo }: { days: SalesDay[]; demo: boolean }) {
  const [period, setPeriod] = useState(7);
  const [selected, setSelected] = useState<string | null>(null);
  const series = days.slice(-period);
  const totals = salesTotals(series);
  const last = series[period - 1];
  const current = series.find(d => d.day === selected) ?? last;
  const peak = Math.max(...series.map(d => d.revenue_cents), 1);
  const file = `lace-${demo ? "sample-" : ""}sales-${series[0].day}-to-${last.day}.csv`;

  return (
    <section aria-labelledby="sales-title" className={styles.surface}>
      <div className={styles.head}>
        <h2 id="sales-title">Sales</h2>
        <div role="group" aria-label="Sales period" className={styles.range}>
          {[7, 14].map(n => (
            <button key={n} aria-pressed={period === n}
              onClick={() => { setPeriod(n); setSelected(null); }}>{n} days</button>
          ))}
        </div>
      </div>
      <div className={styles.amount}>
        <strong>{formatCentsExact(totals.cents)}</strong>
        <span>{totals.orders} {totals.orders === 1 ? "order" : "orders"} placed</span>
      </div>
      <div className={styles.bars} role="group" aria-label="Daily sales, select a date for details">
        {series.map(d => (
          <button key={d.day} type="button" aria-label={`${dayLabel(d.day)}, ${formatCentsExact(d.revenue_cents)}, ${d.new_orders} orders`}
            aria-pressed={current === d} onClick={() => setSelected(d.day)}>
            <span style={{ height: `${100 * d.revenue_cents / peak}%` }} />
            <small>{d.day.slice(-2)}</small>
          </button>
        ))}
      </div>
      <div className={styles.readout}>
        <p aria-live="polite">{dayLabel(current.day)} · {formatCentsExact(current.revenue_cents)} · {current.new_orders} {current.new_orders === 1 ? "order" : "orders"}</p>
        <a className={styles.link} href={`data:text/csv;charset=utf-8,${encodeURIComponent(salesCsv(series))}`} download={file}>
          <Download size={15} /> Export CSV
        </a>
      </div>
      <p className={styles.note}>
        {dayLabel(series[0].day)} – {dayLabel(last.day)} · Sales include shipping and tax on paid, processing, shipped and delivered orders.
      </p>
    </section>
  );
}
