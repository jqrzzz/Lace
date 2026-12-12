"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, ChevronDown, PackageOpen, RefreshCw, RotateCcw, Search } from "lucide-react";
import { usePurchaseSnapshot } from "../useDemoReceipts";
import {
  DEFAULT_LEAD, DEFAULT_SAFETY, MAX_LEAD, MAX_SAFETY, WINDOW_DAYS,
  planStock, type RestockSnapshot,
} from "@/lib/lace/replenishment";
import { sampleDeliveries } from "@/lib/lace/replenishment-demo";
import { colorHexFor } from "@/lib/product-colors";
import styles from "./RestockPlanner.module.css";

function days(n: number) { return n + (n === 1 ? " day" : " days"); }
function units(n: number) { return n.toLocaleString("en-US") + (n === 1 ? " unit" : " units"); }

type Item = ReturnType<typeof planStock>["items"][number];

function ColorPlan({ item, horizon, owner }: { item: Item; horizon: number; owner: boolean }) {
  const { stock, held, inbound, sold, suggested, sku, color, name, target, demand, threshold } = item;
  const need = target + held;
  const allocated = Math.min(stock, need);
  const incoming = Math.min(need - allocated, inbound);
  return (
    <li className={styles.item}>
      <div className={styles.title}>
        <div className={styles.color}>
          <span aria-hidden style={{ backgroundColor: colorHexFor(color) }} />
          <div>
            <h3>{name} · {color}</h3>
            <p>{sku}</p>
          </div>
        </div>
        <strong className={suggested ? "text-burgundy" : "text-warm-gray"}>
          {suggested ? "Order " + units(suggested) : incoming ? "Covered on arrival" : "Covered"}
        </strong>
      </div>
      <div className={styles.coverage} aria-hidden>
        <span className={styles.stock} style={{ flexGrow: allocated }}/>
        <span className={styles.inbound} style={{ flexGrow: incoming }}/>
        <span className={styles.gap} style={{ flexGrow: suggested }}/>
      </div>
      <dl className={styles.numbers}>
        {[["Sold in 28 days", sold], ["On hand", stock], ["On order", inbound], ["Still owed", held], ["Target", target]].map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value.toLocaleString("en-US")}</dd></div>
        ))}
      </dl>
      <div className={styles.actions}>
        {owner && suggested > 0 && (
          <Link className={styles.primary} href={"/admin/purchasing?sku=" + encodeURIComponent(sku)}>
            Start purchase <ArrowUpRight size={14} aria-hidden/>
          </Link>
        )}
        {held > 0 && <Link href="/admin/inventory#holds">Check holds</Link>}
        <details>
          <summary>How we calculated this <ChevronDown size={14} aria-hidden/></summary>
          <p>
            {sold ? sold + " sold ÷ " + WINDOW_DAYS + " days × " + horizon + " days gives " + units(demand) + " after rounding up."
              : "No sales were recorded for this color in the last 28 days."}{" "}
            {demand <= threshold
              ? "We used " + units(target) + " to stay above the alert at " + threshold + "."
              : "The estimate exceeds the stock alert at " + threshold + "."}
          </p>
          <p>
            {target} target + {held} still owed − {stock} on hand − {inbound} on order
            {suggested ? " = " + units(suggested) + " to order." : " leaves no additional units to order."}
            {inbound > 0 && " Verify the supplier’s arrival date before relying on these units."}
          </p>
        </details>
      </div>
    </li>
  );
}

export default function RestockPlanner({ snapshot, owner }: { snapshot: RestockSnapshot; owner: boolean }) {
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  const raw = usePurchaseSnapshot(snapshot.demo);
  const [lead, setLead] = useState(DEFAULT_LEAD);
  const [safety, setSafety] = useState(DEFAULT_SAFETY);
  const [filter, setFilter] = useState("All colors");
  const [query, setQuery] = useState("");
  const plan = useMemo(() => planStock(sampleDeliveries(snapshot, raw), lead, safety), [snapshot, raw, lead, safety]);
  const inbound = plan.items.reduce((n, item) => n + item.inbound, 0);
  const held = plan.items.reduce((n, item) => n + item.held, plan.unmatchedHolds);
  const visible = plan.items.filter(row => {
    if (filter === "To order" && !row.suggested) return false;
    if (filter === "On order" && !row.inbound) return false;
    return [row.sku, row.color, row.name].join(" ").toLowerCase().includes(query.trim().toLowerCase());
  });

  return (
    <div className={styles.planner}>
      <header className={styles.title}>
        <div>
          <h1>Restock planner</h1>
          <p>{snapshot.demo ? "Sample demand and purchases in this browser" : "Active colors · Last 28 days of sales"} · {plan.asOf.slice(0, 10)} · {plan.asOf.slice(11, 16)} UTC</p>
        </div>
        <div className="flex items-center flex-wrap gap-x-4">
          <button disabled={refreshing} className={styles.link} onClick={() => startTransition(() => router.refresh())}>
            <RefreshCw size={15} aria-hidden className={refreshing ? "motion-safe:animate-spin" : ""}/>Refresh
          </button>
          {owner && <Link className={styles.link} href="/admin/follow-ups?topic=stock">Add stock reminder</Link>}
          <Link className={styles.link} href="/admin/inventory">Inventory <ArrowUpRight size={15} aria-hidden/></Link>
        </div>
      </header>

      <div className={styles.top}>
        <section className={styles.forecast}>
          <span className={styles.caption}><PackageOpen size={16} aria-hidden/>Suggested purchase</span>
          <div aria-live="polite" aria-atomic="true">
            <strong>{units(plan.suggestedUnits)}</strong>
            <p>Across {plan.skusToOrder} of {plan.activeSkus} active colors for the next {days(lead + safety)}.</p>
          </div>
          <div className={styles.balance}>
            <span>{units(inbound)} on order</span>
            <Link href="/admin/inventory#holds">{units(held)} still owed <ArrowUpRight size={14} aria-hidden/></Link>
          </div>
        </section>
        <section className={styles.panel}>
          <div className={styles.title}>
            <h2>Plan for delivery</h2>
            <button className={styles.link} onClick={() => { setLead(DEFAULT_LEAD); setSafety(DEFAULT_SAFETY); }}>
              <RotateCcw size={14} aria-hidden/>Reset
            </button>
          </div>
          <label>
            <span>Supplier lead time <strong>{days(lead)}</strong></span>
            <input type="range" min={1} max={MAX_LEAD} value={lead} aria-label="Supplier lead time" aria-valuetext={days(lead)} onChange={e => setLead(Number(e.target.value))}/>
          </label>
          <label>
            <span>Safety stock <strong>{days(safety)}</strong></span>
            <input type="range" min={0} max={MAX_SAFETY} value={safety} aria-label="Safety stock" aria-valuetext={days(safety)} onChange={e => setSafety(Number(e.target.value))}/>
          </label>
          <p>Adjustments stay on this page. No purchase is placed.</p>
        </section>
      </div>

      {plan.unmatchedHolds > 0 && <p className={styles.note}>
        {units(plan.unmatchedHolds)} on hold could not be assigned to an active color. These units are excluded from the suggested purchase.{" "}
        <Link href="/admin/inventory#holds">Review holds</Link>
      </p>}
      {!snapshot.demo && plan.items.some(row => row.stock === 999) && <p className={styles.note}>
        A starting count of 999 can be a placeholder. <Link href="/admin/products">Verify physical stock</Link> before relying on this plan.
      </p>}

      <section className={styles.panel}>
        <div className={styles.title}>
          <h2>Plan by color</h2>
          <label className={styles.search}>
            <Search size={16} aria-hidden/>
            <input type="search" placeholder="Search colors or SKUs" aria-label="Search colors or SKUs" value={query} onChange={e => setQuery(e.target.value)}/>
          </label>
        </div>
        <p>The target covers expected sales at the last 28 days’ pace, with at least one unit above each stock alert.
          Add units still owed on paid orders and subtract stock on hand and on order. Confirm incoming delivery dates before buying.</p>
        <div className={styles.title}>
          <div className={styles.filters} role="group" aria-label="Filter plan">
            {["All colors", "To order", "On order"].map(label => (
              <button key={label} aria-pressed={label === filter} onClick={() => setFilter(label)}>{label}</button>
            ))}
          </div>
          <div className={styles.legend}>
            <span><i className={styles.stock}/>On hand</span>
            <span><i className={styles.inbound}/>On order</span>
            <span><i className={styles.gap}/>Shortfall</span>
          </div>
        </div>
        <ul className={styles.list}>
          {visible.map(item => <ColorPlan key={item.sku} item={item} horizon={lead + safety} owner={owner}/>)}
        </ul>
        {!visible.length && <p role="status">{!plan.activeSkus ? "No active colors." : "No colors match these filters."}</p>}
      </section>
    </div>
  );
}
