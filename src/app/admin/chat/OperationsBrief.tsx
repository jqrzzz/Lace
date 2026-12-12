"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Boxes, ChartNoAxesCombined, Gift, RefreshCw, Search, Truck } from "lucide-react";
import type { OperationsBrief } from "@/lib/lace/operations-brief";
import { type SalesDay, dayLabel, salesTotals } from "@/lib/lace/sales-report";
import { restockReport, type RestockSnapshot } from "@/lib/lace/replenishment";
import { sampleDeliveries } from "@/lib/lace/replenishment-demo";
import { usePurchaseSnapshot, useReceivedUnits } from "../useDemoReceipts";
import { cn } from "@/lib/utils";
import OwnerReview, { type Review } from "./OwnerReview";
import { answerFor, type Answer, type Period } from "./quick-answers";

const topics = [
  { id: "shipping", label: "What needs packing?", icon: Truck, href: "/admin/shipping", action: "Open shipping" },
  { id: "stock", label: "What’s running low?", icon: Boxes, href: "/admin/inventory", action: "Open inventory" },
  { id: "giving", label: "How many gifts need matching?", icon: Gift, href: "/admin/mission?status=pending", action: "Open giving" },
  { id: "sales", label: "How are sales?", icon: ChartNoAxesCombined, href: "/admin", action: "Sales overview" },
] as const;

function quantity(n: number, unit: string) {
  return n.toLocaleString("en-US") + " " + unit + (n === 1 ? "" : "s");
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

type Plan = ReturnType<typeof restockReport>;

export default function OperationsPanel({ brief, sales, restock, sample, salesFirst, reviewFirst, review }: {
  reviewFirst?: boolean; review?: Review;
  brief: OperationsBrief; sales: SalesDay[] | null; restock: Plan | null; sample: RestockSnapshot | null; salesFirst: boolean;
}) {
  const [answer, setAnswer] = useState<Answer>({ id: reviewFirst ? "review" : salesFirst ? "sales" : "shipping" });
  const [query, setQuery] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const { shipping, giving, asOf } = brief;
  const received = useReceivedUnits(brief.demo);
  const alerts = brief.demo && brief.stock?.alerts.map(v => ({ ...v, stock: v.stock + received(v.sku) }))
    .filter(v => v.stock <= v.threshold).sort((a, b) => a.stock - b.stock);
  const stock = alerts ? {
    alerts: alerts.slice(0, 5), outOfStock: alerts.filter(v => v.stock === 0).length,
    low: alerts.filter(v => v.stock > 0).length,
  } : brief.stock;
  const labels = {
    shipping: shipping && quantity(shipping.count, "order"),
    stock: stock && quantity(stock.low + stock.outOfStock, "SKU"),
    giving: giving && quantity(giving.pendingGifts, "gift"),
    sales: sales && usd.format(salesTotals(sales.slice(-7)).cents / 100) + " · 7 days",
  };
  const topic = topics.find(t => t.id === answer.id);

  function ask() {
    if (!query.trim()) return;
    setAnswer(answerFor(query, !!review));
  }

  return (
    <section aria-label="Operations brief" className="rounded-2xl bg-paper border border-border p-4 sm:p-6 wrap-anywhere">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 mb-3">
        <p className="text-xs font-medium text-burgundy">
          {brief.demo ? "Sample data" : "Store records"} · Read-only
        </p>
        <div className="flex gap-3 items-center text-xs text-warm-gray">
          <time dateTime={asOf}>{asOf.slice(11, 16)} UTC</time>
          <button
            type="button"
            disabled={pending}
            onClick={() => startTransition(() => router.refresh())}
            className="inline-flex gap-1.5 items-center text-burgundy py-2 hover:underline disabled:opacity-60"
          >
            <RefreshCw aria-hidden size={14} className={pending ? "motion-safe:animate-spin" : ""} />
            {pending ? "Refreshing…" : "Refresh"}
          </button>
        </div>
      </div>
      <div role="search" aria-label="Quick answers" className="flex gap-2 flex-wrap">
        <input aria-label="Ask a quick question" aria-describedby="quick-help" value={query}
          className="min-w-0 flex-[1_1_16rem] px-4 py-3 bg-paper border border-border rounded-xl text-base text-ink placeholder:text-warm-gray"
          placeholder="What should I restock?" autoComplete="off" maxLength={240}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && !e.nativeEvent.isComposing) ask(); }}
        />
        <button type="button" disabled={!query.trim()} onClick={ask} aria-controls="operations-answer"
          className="flex-[1_1_auto] sm:flex-none bg-burgundy text-white rounded-xl py-3 px-4 text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-60">
          <Search size={16} aria-hidden /> Find answer
        </button>
      </div>
      <p id="quick-help" className="text-xs text-warm-gray mt-2 mb-4 leading-relaxed">
        Your question stays in this tab. Keywords select a report from the records below.
      </p>
      <div role="group" aria-label="Quick questions" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2">
        {topics.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-controls="operations-answer"
            aria-pressed={t.id === answer.id}
            onClick={() => { setAnswer({ id: t.id }); setQuery(""); }}
            className={cn(
              "text-left flex sm:flex-col sm:items-start items-center gap-2 p-3 rounded-xl border transition-colors",
              t.id === answer.id ? "border-burgundy bg-cream text-burgundy" : "border-border-light hover:border-gold text-ink"
            )}
          >
            <t.icon size={18} aria-hidden className="shrink-0 text-gold-dark" />
            <span className="text-sm text-balance font-medium">{t.label}</span>
            <span className="ml-auto sm:ml-0 sm:mt-auto text-xs sm:text-base tabular-nums">{labels[t.id] ?? "Unavailable"}</span>
          </button>
        ))}
      </div>
      {review && (
        <button type="button" aria-pressed={answer.id === "review"} aria-controls="operations-answer"
          onClick={() => { setAnswer({ id: "review" }); setQuery(""); }}
          className="mt-2 w-full text-left px-3 py-3 rounded-xl border border-border-light hover:border-gold aria-pressed:border-burgundy aria-pressed:bg-cream text-burgundy text-sm">
          <span className="font-medium">Compare SKU margins, giving and production</span>
          <span className="text-xs block sm:inline sm:ml-3">Owner only</span>
        </button>
      )}
      <div aria-live="polite" aria-busy={pending} id="operations-answer" className="mt-5">
        {topic && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 mb-2">
            <h2 className="font-heading text-2xl text-ink">{topic.label}</h2>
            <Link prefetch={false} href={topic.href} className="inline-flex gap-1 py-2 items-center text-sm text-burgundy hover:underline">
              {topic.action} <ArrowUpRight size={15} aria-hidden />
            </Link>
          </div>
        )}
        {topic && !labels[topic.id] && <p className="text-sm text-warm-gray">This report couldn’t be loaded. Refresh or open the source to check.</p>}
        {answer.id === "shipping" && shipping && <ShippingAnswer shipping={shipping} />}
        {answer.id === "stock" && stock && <StockAnswer stock={stock} />}
        {answer.id === "giving" && giving && <GivingAnswer giving={giving} />}
        {answer.id === "sales" && sales && <SalesAnswer sales={sales} period={answer.period ?? "week"}
          onPeriod={period => { setAnswer({ id: "sales", period }); setQuery(""); }} />}
        {answer.id === "review" && review && <OwnerReview {...review} demo={brief.demo}/>}
        {answer.id === "demand" && <BuyingAnswer restock={restock} sample={sample}/>}
        {answer.id === "blocked" && (
          <p className="text-sm">Quick answers can only read reports. Nothing was changed or sent. Use the relevant store page to make changes.</p>
        )}
        {answer.id === "help" && (
          <p className="text-sm">I can show packing, stock alerts, gifts or sales from the last 14 days. Try “How were sales yesterday?” or “What needs packing?”</p>
        )}
      </div>
      {(answer.id === "demand" || answer.id === "stock") && (
        <Link prefetch={false} href="/admin/replenishment" className="inline-flex items-center gap-1 py-2 text-sm text-burgundy font-medium hover:underline">
          Restock planner <ArrowUpRight size={15} aria-hidden />
        </Link>
      )}
      {brief.demo && (
        <p className="text-xs text-warm-gray border-t border-border-light pt-4 mt-3 leading-relaxed">
          Sample stock includes deliveries recorded in this browser. Shipping, sales and giving use example orders.
        </p>
      )}
    </section>
  );
}

const periods: [Period, string][] = [["day", "Latest day"], ["yesterday", "Previous day"], ["week", "7 days"], ["fortnight", "14 days"]];
function SalesAnswer({ sales, period, onPeriod }: { sales: SalesDay[]; period: Period; onPeriod: (period: Period) => void }) {
  const days = period === "day" ? sales.slice(-1) : period === "yesterday" ? sales.slice(-2, -1)
    : period === "week" ? sales.slice(-7) : sales;
  const total = salesTotals(days);
  const previous = salesTotals(sales.slice(0, 7));
  return (
    <div className="space-y-3">
      <div role="group" aria-label="Sales period" className="flex flex-wrap gap-1 text-xs">
        {periods.map(([id, label]) => (
          <button type="button" key={id} aria-pressed={period === id} onClick={() => onPeriod(id)}
            className="py-2 px-3 rounded-lg border border-border aria-pressed:bg-cream aria-pressed:border-burgundy aria-pressed:text-burgundy">
            {label}
          </button>
        ))}
      </div>
      <div className="rounded-xl bg-cream p-4 text-sm text-ink">
        <p className="text-xs text-warm-gray">
          {days.length > 1 && dayLabel(days[0].day) + " – "}{dayLabel(days[days.length - 1].day, true)}
        </p>
        <p className="my-1"><strong className="text-2xl font-medium tabular-nums">{usd.format(total.cents / 100)}</strong> · {quantity(total.orders, "order")} placed</p>
        {period === "week" && <p>Previous 7 days · {usd.format(previous.cents / 100)} · {quantity(previous.orders, "order")} placed</p>}
      </div>
      <p className="text-xs leading-relaxed text-warm-gray">
        Sales include shipping and tax on paid, processing, shipped and delivered orders. Counts cover all orders placed. The latest day may still be in progress.
      </p>
    </div>
  );
}

function ShippingAnswer({ shipping: { count, oldest } }: { shipping: NonNullable<OperationsBrief["shipping"]> }) {
  return (
    <>
      <p className="text-sm text-warm-gray">
        {count === 0 ? "No paid or processing orders are waiting for shipment." :
          `Showing ${oldest.length} of ${quantity(count, "order")} in the shipping queue, oldest first.`}
      </p>
      <ul className="divide-y divide-border-light mt-2 text-sm">
        {oldest.map(({ number, status, issues }, i) => (
          <li key={number ?? i} className="py-3 flex flex-wrap justify-between items-center gap-x-4 gap-y-1">
            <div className="flex items-center gap-3">
              {number ? (
                <Link prefetch={false} href={`/admin/orders/${encodeURIComponent(number)}?status=to-ship`} className="font-medium text-burgundy underline underline-offset-4">
                  {number}
                </Link>
              ) : <span>Unnumbered order</span>}
              <span className="text-xs text-warm-gray capitalize">{status}</span>
            </div>
            <span className={issues.length ? "text-burgundy font-medium" : "text-charcoal"}>
              {issues.length ? issues.join(" · ") : "Ready to pack"}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

function StockAnswer({ stock: { outOfStock, low, alerts } }: { stock: NonNullable<OperationsBrief["stock"]> }) {
  return (
    <>
      <p className="text-sm text-warm-gray">
        {alerts.length === 0 ? "No active SKUs are at or below their alert thresholds." :
          `Active SKUs · ${outOfStock} out of stock · ${low} running low`}
        {alerts.length < outOfStock + low && ` · Showing the lowest ${alerts.length}`}
      </p>
      <ul className="divide-y divide-border-light mt-2 text-sm">
        {alerts.map(({ sku, stock, threshold }) => (
          <li key={sku} className="flex flex-wrap justify-between gap-2 items-center py-3">
            <span className="font-medium text-charcoal">{sku}</span>
            <span className="text-charcoal tabular-nums">
              {stock === 0 ? <strong className="text-burgundy font-medium">Out of stock</strong> : `${stock} left`}
              <span className="text-warm-gray"> · Alert at {threshold}</span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

function GivingAnswer({ giving }: { giving: NonNullable<OperationsBrief["giving"]> }) {
  return (
    <div className="space-y-3 text-sm leading-relaxed text-charcoal">
      <p>
        {giving.pendingGifts
          ? `${quantity(giving.pendingGifts, "gift")} awaiting a community · ${quantity(giving.pendingVeils, "veil")} in total.`
          : "No gifts are waiting for a community."}
      </p>
      <p>
        {giving.assignedGifts
          ? `${quantity(giving.assignedVeils, "veil")} in ${quantity(giving.assignedGifts, "assigned gift")} awaiting delivery, including shipped veils. `
          : "No assigned gifts are awaiting delivery. "}
        <Link prefetch={false} href="/admin/mission?status=assigned" className="text-burgundy underline underline-offset-4">Review assigned gifts</Link>
      </p>
    </div>
  );
}

function BuyingAnswer({ restock, sample }: { restock: Plan | null; sample: RestockSnapshot | null }) {
  const raw = usePurchaseSnapshot(!!sample);
  const plan = sample ? restockReport(sampleDeliveries(sample, raw)) : restock;
  if (!plan) return <p className="text-sm">I couldn’t verify demand and incoming stock. Check the planner before buying.</p>;
  const priorities = plan.items.filter(item => item.suggested > 0).slice(0, 3);
  return (
    <div className="text-sm leading-relaxed space-y-2">
      <h2 className="font-heading text-2xl">Planning the next delivery</h2>
      <p>The estimate is <strong>{quantity(plan.suggestedUnits, "unit")}</strong> across {quantity(plan.skusToOrder, "color")}, based on {plan.windowDays} days of sales, {plan.leadDays} days for delivery and {plan.safetyDays} days of safety stock.</p>
      {priorities.length > 0 && (
        <ul aria-label="Top restock suggestions" className="divide-y divide-border-light">
          {priorities.map(row => (
            <li className="flex justify-between gap-2 flex-wrap py-2" key={row.sku}>
              <span>{row.sku}<small className="block text-xs text-warm-gray mt-1">{row.sold} sold · {row.stock} on hand · {row.inbound} on order · {row.held} still owed</small></span>
              <strong className="font-medium text-burgundy">{quantity(row.suggested, "unit")} suggested</strong>
            </li>
          ))}
        </ul>
      )}
      {!!plan.unmatchedHolds && <p>{quantity(plan.unmatchedHolds, "held unit")} excluded because the color could not be matched.</p>}
      <p className="text-xs text-warm-gray">{plan.skusToOrder > priorities.length && "Showing the three largest shortages. "}Check physical counts and arrival dates before ordering.</p>
    </div>
  );
}
