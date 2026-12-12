"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Boxes, Gift, RefreshCw, Truck } from "lucide-react";
import type { OperationsBrief } from "@/lib/lace/operations-brief";
import { useReceivedUnits } from "../useDemoReceipts";
import { cn } from "@/lib/utils";

const topics = [
  { id: "shipping", label: "What needs packing?", icon: Truck, href: "/admin/shipping", action: "Open shipping" },
  { id: "stock", label: "What’s running low?", icon: Boxes, href: "/admin/inventory", action: "Open inventory" },
  { id: "giving", label: "How many gifts need matching?", icon: Gift, href: "/admin/mission?status=pending", action: "Open giving" },
] as const;

function quantity(n: number, unit: string) {
  return n.toLocaleString("en-US") + " " + unit + (n === 1 ? "" : "s");
}

export default function OperationsPanel({ brief }: { brief: OperationsBrief }) {
  const [topic, setTopic] = useState<typeof topics[number]>(topics[0]);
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
  };

  return (
    <section aria-label="Operations brief" className="rounded-2xl bg-white border border-border p-4 sm:p-6 wrap-anywhere">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 mb-4">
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
      <div role="group" aria-label="Quick questions" className="grid md:grid-cols-3 gap-2">
        {topics.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-controls="operations-answer"
            aria-pressed={t.id === topic.id}
            onClick={() => setTopic(t)}
            className={cn(
              "text-left flex md:flex-col md:items-start items-center gap-2 p-3 sm:p-4 rounded-xl border transition-colors",
              t.id === topic.id ? "border-burgundy bg-cream text-burgundy" : "border-border-light hover:border-gold text-charcoal"
            )}
          >
            <t.icon size={18} aria-hidden className="shrink-0 text-gold-dark" />
            <span className="text-sm text-balance font-medium">{t.label}</span>
            <span className="ml-auto md:ml-0 md:mt-auto text-xs md:text-base tabular-nums shrink-0">{labels[t.id] ?? "Unavailable"}</span>
          </button>
        ))}
      </div>
      <div aria-live="polite" aria-busy={pending} id="operations-answer" className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4 mb-2">
          <h2 className="font-heading text-2xl text-charcoal">{topic.label}</h2>
          <Link href={topic.href} className="inline-flex gap-1 py-2 items-center text-sm text-burgundy hover:underline">
            {topic.action} <ArrowUpRight size={15} aria-hidden />
          </Link>
        </div>
        {!brief[topic.id] && <p className="text-sm text-warm-gray">This queue couldn’t be loaded. Refresh or open the full list to check.</p>}
        {topic.id === "shipping" && shipping && <ShippingAnswer shipping={shipping} />}
        {topic.id === "stock" && stock && <StockAnswer stock={stock} />}
        {topic.id === "giving" && giving && <GivingAnswer giving={giving} />}
      </div>
      {brief.demo && (
        <p className="text-xs text-warm-gray border-t border-border-light pt-4 mt-5">
          Sample stock includes deliveries recorded in this browser. Shipping and giving use example orders.
        </p>
      )}
    </section>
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
                <Link href={`/admin/orders/${encodeURIComponent(number)}?status=to-ship`} className="font-medium text-burgundy underline underline-offset-4">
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
        <Link href="/admin/mission?status=assigned" className="text-burgundy underline underline-offset-4">Review assigned gifts</Link>
      </p>
    </div>
  );
}
