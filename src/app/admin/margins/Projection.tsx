"use client";

import { useState } from "react";
import { FREE_SHIPPING_CENTS, STANDARD_SHIPPING_CENTS } from "@/lib/lace/delivery";
import { projectSale, type Costs } from "@/lib/lace/unit-costs";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const money = (cents: number) => usd.format(cents / 100);

export default function Projection({ price, costs, onTry }: {
  price: number | null; costs: Costs | null; onTry: (price: number) => void;
}) {
  const [units, setUnits] = useState(25);
  if (!price || !costs) return (
    <div className="bg-paper rounded-2xl p-6 border border-border text-sm">
      <h2 className="text-3xl mb-2">Estimated contribution</h2>
      <p role="status">{!price ? "Enter a positive trial price up to $999,999.99 with at most two decimals." :
        "Complete the cost fields to see your margin, gift budget and suggested price."}</p>
    </div>
  );
  const estimate = projectSale(price, costs);
  const { shipping, received, contribution, fee, margin, onTarget, recommended } = estimate;
  const segments = [
    ["Veil and finishing", costs.supply_cents + costs.labor_cents, "#8d4358"],
    ["Packing and delivery", costs.packaging_cents + costs.postage_cents, "#d9999b"],
    ["Matched gift", costs.gift_cents, "#cd983c"],
    ["Payment fee", fee, "#95849d"],
    ["Contribution", contribution, "#448073"],
  ] as const;
  return (
    <section className="min-w-0 rounded-2xl overflow-hidden border border-border bg-paper">
      <div className="relative isolate overflow-hidden bg-linear-to-br from-[#703046] to-[#3a1626] text-white p-5 sm:p-6">
        <div aria-hidden className="absolute -right-10 -top-12 -z-10 size-60 bg-[url(/brand/rosette.svg)] bg-contain opacity-[.09] brightness-0 invert" />
        <p className="text-xs text-[#f5d7b2] uppercase tracking-[.12em]">Estimated contribution</p>
        <div aria-live="polite" aria-atomic="true" className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mt-2 mb-3">
          <strong className="text-[2.4rem] leading-tight tracking-tight font-medium">{money(contribution)}</strong>
          <span className="text-[#ffeddd] text-sm">{(margin * 100).toFixed(2)}% margin</span>
        </div>
        <div className="rounded-xl px-3 py-2.5 bg-white/10 backdrop-blur-sm border border-white/15 text-sm flex flex-wrap items-center justify-between gap-2">
          {onTarget ? "Meets" : "Below"} your {(costs.target_bps / 100).toFixed(2)}% goal
          {recommended && <button type="button" className="underline underline-offset-2 text-[#ffe1ad]" onClick={() => onTry(recommended)}>Try {money(recommended)}</button>}
        </div>
        <p className="mt-2.5 text-xs text-[#f2dce2]">{recommended ?
          "Suggested price covers your goal with free shipping, rounded up to whole dollars." :
          "The price needed for this goal exceeds the trial range."}</p>
      </div>
      <div className="px-5 sm:px-6 py-5 space-y-3">
        <div className="text-sm flex flex-wrap justify-between gap-1">
          <span>Sale + {money(shipping)} shipping</span><strong>{money(received)}</strong>
        </div>
        <div aria-hidden className="flex h-2.5 rounded-full overflow-hidden">
          {segments.map(([label, value, color]) => value > 0 && <div key={label}
            className="motion-safe:transition-[flex-grow] duration-300" style={{ background: color, flexGrow: value }} />)}
        </div>
        <dl className="text-[13px] space-y-1.5">
          {segments.map(([label, value, color]) => (
            <div className="flex flex-wrap justify-between gap-x-3" key={label}>
              <dt className="flex items-center gap-2"><span aria-hidden className="w-2 h-2 rounded-full" style={{ background: color }}/>{label}</dt>
              <dd>{money(value)}</dd>
            </div>
          ))}
        </dl>
        <div className="pt-4 border-t border-border-light">
          <label htmlFor="sales" className="text-sm flex flex-wrap justify-between items-center gap-x-2">
            <span>{units} orders · {units} matched gifts</span>
            <strong className="text-burgundy">{money(contribution * units)} left</strong>
          </label>
          <input id="sales" type="range" min={1} max={250} value={units} onChange={e => setUnits(Number(e.target.value))}
            className="block w-full mt-1 h-6 accent-burgundy" />
          <p className="text-xs text-warm-gray">Gift budget included · {money(costs.gift_cents * units)}</p>
        </div>
        <p className="text-xs leading-relaxed text-warm-gray">
          One US order per veil. Shipping is {money(STANDARD_SHIPPING_CENTS)} below {money(FREE_SHIPPING_CENTS)}.
          Margin uses receipts before tax and excludes overhead, discounts and returns.
        </p>
      </div>
    </section>
  );
}
