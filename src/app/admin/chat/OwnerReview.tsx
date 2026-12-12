"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { canProject, contributions, type MarginInput } from "@/lib/studio/contribution";
import type { Workflow } from "@/lib/studio/report-schemas";
import { starters, topics } from "@/lib/studio/follow-ups-shared";
import { FREE_SHIPPING_CENTS } from "@/lib/lace/delivery";
import { hundredths } from "@/lib/lace/unit-costs";

export type Review = { margins: MarginInput[] | null; stages: Workflow | null };

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const money = (cents: number) => usd.format(cents / 100);
const field = "mt-1 block w-full rounded-lg border border-border bg-paper p-2.5 text-base";
const link = "text-burgundy underline underline-offset-4";

function Compare({ inputs }: { inputs: MarginInput[] }) {
  const [selection, setSelection] = useState("");
  const [price, setPrice] = useState("");
  const summary = useMemo(() => contributions(inputs), [inputs]);
  const options = inputs.filter(canProject);
  const excluded = inputs.filter(row => !canProject(row));
  const sku = options.find(row => row.sku === selection)?.sku ?? summary.items[0]?.sku;
  const trial = hundredths(price);
  const row = sku && contributions(inputs, { sku, trialCents: trial || undefined }).items[0];

  function select(value: string) {
    setSelection(value);
    setPrice("");
  }

  return (
    <>
      <p>
        {summary.projectedSkus} of {summary.matchedSkus} active SKUs estimated · {summary.belowGoal} below goal
        {!!summary.missingCosts && <> · {summary.missingCosts} missing costs</>}
        {!!summary.priceIssues && <> · {summary.priceIssues} need a price check</>}
      </p>
      {excluded.length > 0 && (
        <details className="my-2">
          <summary className="cursor-pointer text-burgundy py-1">Review excluded SKUs</summary>
          <ul>
            {excluded.map(item => (
              <li key={item.sku} className="py-1">
                <Link prefetch={false} className={link} href={"/admin/margins?sku=" + encodeURIComponent(item.sku)}>{item.sku}</Link>
                {item.conflict || item.retailCents < 1 ? " · Check catalog pricing" : " · Save a cost card"}
              </li>
            ))}
          </ul>
        </details>
      )}
      {row ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 mt-3">
            <label>SKU
              <select className={field} value={row.sku} onChange={e => select(e.target.value)}>
                {options.map(item => <option key={item.sku}>{item.sku}</option>)}
              </select>
            </label>
            <label>Trial retail price in USD
              <input inputMode="decimal" autoComplete="off" maxLength={9} className={field}
                value={price} placeholder={(row.current.retailCents / 100).toFixed(2)} aria-invalid={!!price && !trial}
                onChange={e => setPrice(e.target.value)}/>
            </label>
          </div>
          {price && !trial && <p className="text-burgundy">Enter $0.01 to $999,999.99 with up to two decimals.</p>}
          <div className="grid sm:grid-cols-2 gap-3 mt-3 tabular-nums">
            {[row.current, row.trial].map((p, index) => (
              <div key={index} className="bg-cream p-4 rounded-xl">
                {p ? (
                  <>
                    <p className="text-xs">{index ? "Trial" : "Current"} · {money(p.retailCents)} + {money(p.shippingCents)} shipping</p>
                    <p className="mt-1"><strong className="text-2xl font-medium">{money(p.contributionCents)}</strong> contribution</p>
                    <p>{(p.marginBps / 100).toFixed(2)}% margin · {p.meetsGoal ? "On target" : "Below goal"}</p>
                    {index > 0 && row.changeCents !== null && (
                      <p className="font-medium text-burgundy">{row.changeCents > 0 && "+"}{money(row.changeCents)} per order</p>
                    )}
                  </>
                ) : (
                  <p>Enter a trial price to compare. At {money(FREE_SHIPPING_CENTS)} and above,
                    the customer gets free shipping. The studio still pays postage.</p>
                )}
              </div>
            ))}
          </div>
          <p className="mt-3">
            <Link prefetch={false} className={link} href={"/admin/margins?sku=" + encodeURIComponent(row.sku)}>
              Open {row.sku} in Margins
            </Link>
          </p>
          <details className="my-3">
            <summary className="cursor-pointer text-burgundy py-2">Highest estimated contributions · Current retail</summary>
            <ol className="divide-y divide-border-light tabular-nums">
              {summary.items.map(item => (
                <li key={item.sku}>
                  <button type="button" className="w-full flex flex-wrap justify-between gap-x-3 py-2 text-left"
                    aria-pressed={item.sku === row.sku} onClick={() => select(item.sku)}>
                    <span className={link}>{item.sku}</span>
                    <span>{money(item.current.contributionCents)} · {(item.current.marginBps / 100).toFixed(2)}%</span>
                  </button>
                </li>
              ))}
            </ol>
            {summary.truncated && <p>Showing the top ten. Select any estimated SKU above to compare.</p>}
          </details>
        </>
      ) : <p>Check retail prices and save a cost card in Margins to compare a SKU.</p>}
    </>
  );
}

function Stages({ gifts: g, runs: r }: Workflow) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <h3 className="font-heading text-xl">Gift veils</h3>
        <p>{g.pending + g.allocated + g.shipped} still owed · {g.delivered} delivered</p>
        <p>{g.pending} pending · {g.allocated} allocated · {g.shipped} in transit</p>
        <div className="flex flex-wrap gap-x-4">
          {g.pending > 0 && <Link href="/admin/mission?status=pending" className={link}>Match pending gifts</Link>}
          {g.allocated + g.shipped > 0 &&
            <Link href="/admin/mission?status=assigned" className={link}>Check shipments</Link>}
          <Link href="/admin/mission?status=delivered" className={link}>Review delivery evidence</Link>
        </div>
      </div>
      <div>
        <h3 className="font-heading text-xl">Production batches</h3>
        <p>{r.sample} sample · {r.approved} approved · {r.cutting} cutting</p>
        <p>{r.inspected} inspected · {r.cancelled} cancelled</p>
        <Link href="/admin/production" className={link}>Review samples and inspections</Link>
      </div>
    </div>
  );
}

export default function OwnerReview({ margins, stages, demo }: Review & { demo: boolean }) {
  return (
    <div className="text-sm space-y-5 leading-relaxed">
      <div>
        <h2 className="font-heading text-2xl">What remains after a gift?</h2>
        <p className="mb-3 text-xs leading-relaxed text-warm-gray">
          {demo ? "Based on starting Sourcing examples, including an unquoted pendant allowance. The Margins demo uses its own sample card. Browser edits are excluded. " : "Based on saved cost cards. "}
          One US order includes shipping collected, less materials, labor, packaging, postage, a matched gift and payment fees.
          Excludes overhead, tax, discounts and returns. Trial prices stay in this tab.
        </p>
        {margins ? <Compare inputs={margins}/> : <p>Couldn’t verify the cost cards. <Link href="/admin/margins" className={link}>Open Margins</Link> to check.</p>}
      </div>
      {stages ? <Stages {...stages}/> : <p>Gift and production stages are unavailable. Refresh to try again.</p>}
      <div className="border-t border-border-light pt-4">
        <h3 className="font-heading text-xl">Prepare a follow-up</h3>
        <p className="text-xs text-warm-gray">Choose an editable starter. You decide whether to save a task. Nothing is sent.</p>
        <div className="flex flex-wrap gap-x-5 gap-y-2 mt-2">
          {(["purchasing","production","marketing","giving"] as const).map(topic => (
            <Link key={topic} className={link} href={"/admin/follow-ups?topic=" + topic} title={starters[topic]?.title}>{topics[topic]}</Link>
          ))}
        </div>
        <p className="mt-2">
          Preview a playbook for a <Link className={link} href="/admin/chat?playbook=sample_request">sample request</Link>
          {" or a "}<Link className={link} href="/admin/chat?playbook=bilingual_launch">bilingual launch</Link>.
        </p>
      </div>
    </div>
  );
}
