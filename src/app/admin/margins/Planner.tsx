"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, Check, RotateCcw } from "lucide-react";
import { adminFetchJSON } from "@/lib/admin-fetch";
import { costFields, hundredths, keys, readCosts, type CostCard, type CostKey, type Costs } from "@/lib/lace/unit-costs";
import { latestCosts, type StockRow } from "@/lib/lace/studio-stock";
import { colorHexFor } from "@/lib/product-colors";
import { useDemoReceipts } from "../useDemoReceipts";
import { collections, pendantFinishes, projectRun } from "@/lib/lace/sourcing";
import { useDraft } from "../sourcing/useDraft";
import Projection, { money } from "./Projection";

const sample: Costs = {
  supply_cents: 1350, labor_cents: 550, packaging_cents: 175, postage_cents: 520,
  gift_cents: 950, fixed_fee_cents: 30, fee_bps: 290, target_bps: 3000,
};
type Fields = Record<CostKey, string>;
type Props = {
  rows: (StockRow & { category?: string })[];
  requestedCollection?: string;
  demo: boolean;
  cards: Record<string, CostCard>;
  receipts: ReturnType<typeof latestCosts>;
  sku?: string;
};
const storageKey = "lace:margin-demo:v1";
const noData = () => null;
function snapshot() {
  try { return localStorage.getItem(storageKey); } catch { return null; }
}
function subscribe(fn: () => void) {
  window.addEventListener("storage", fn);
  window.addEventListener(storageKey, fn);
  return () => {
    window.removeEventListener("storage", fn);
    window.removeEventListener(storageKey, fn);
  };
}
function demoCards(raw: string | null): Record<string, CostCard> {
  const cards: Record<string, CostCard> = {};
  try {
    for (const [id, entry] of Object.entries<CostCard>(JSON.parse(raw ?? "{}"))) {
      const values = readCosts(entry?.values);
      if (values && Number.isSafeInteger(entry.revision) && entry.revision > 0) cards[id] = { values, revision: entry.revision };
    }
  } catch { return {}; }
  return cards;
}
function fieldsFor(costs?: Costs) {
  return Object.fromEntries(keys.map(k => [k, costs ? (costs[k] / 100).toFixed(2) : ""])) as Fields;
}

export default function Planner({ rows, demo, cards, receipts, sku, requestedCollection }: Props) {
  const router = useRouter();
  const deliveries = useDemoReceipts(demo);
  const raw = useSyncExternalStore(subscribe, demo ? snapshot : noData, noData);
  const stored = demo ? demoCards(raw) : cards;
  const [saved, setSaved] = useState<Record<string, CostCard>>({});
  const [id, setId] = useState((rows.find(v => v.sku === sku) ?? rows[0]).id);
  const row = rows.find(v => v.id === id) ?? rows[0];
  const group = collections.find(c => c !== "traveler" && c === row.category);
  const { draft } = useDraft(group);
  const quote = group && draft ? projectRun(group, draft) : null;
  const card = (saved[row.id]?.revision ?? 0) > (stored[row.id]?.revision ?? 0) ? saved[row.id] : stored[row.id];
  const [edit, setEdit] = useState<{ fields: Fields; revision: number } | null>(null);
  const [trial, setTrial] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const receipt = (demo ? latestCosts(deliveries) : receipts)[row.id];
  const fields = edit?.fields ?? fieldsFor(card?.values ?? (demo ? sample : undefined));
  const values = readCosts(Object.fromEntries(keys.map(k => [k, hundredths(fields[k])])));
  const price = trial ?? (row.price / 100).toFixed(2);
  const priceCents = hundredths(price);
  function change(k: CostKey, value: string) {
    setMessage("");
    setEdit({ fields: { ...fields, [k]: value }, revision: edit?.revision ?? card?.revision ?? 0 });
  }

  function writeDemo(next: Record<string, CostCard>) {
    localStorage.setItem(storageKey, JSON.stringify(next));
    window.dispatchEvent(new Event(storageKey));
  }
  async function save() {
    if (!values || busy) return;
    setMessage("");
    setBusy(true);
    const revision = edit?.revision ?? card?.revision ?? 0;
    try {
      if (demo) {
        const current = demoCards(snapshot());
        if ((current[id]?.revision ?? 0) !== revision) throw new Error("This estimate changed. Reload to check the latest values.");
        writeDemo({ ...current, [id]: { values, revision: revision + 1 } });
      } else {
        const result = await adminFetchJSON<{ revision: number }>("/api/admin/margins", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ variant: id, revision, values }),
        });
        setSaved(prev => ({ ...prev, [id]: { values, revision: result.data.revision } }));
        router.refresh();
      }
      setEdit(null);
      setMessage(demo ? "Saved in this browser. Store prices are unchanged." : "Costs saved. Store prices are unchanged.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Couldn’t save these costs.");
    } finally { setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 text-ink tabular-nums [overflow-wrap:anywhere]">
      <header className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-[clamp(2.25rem,4vw,3rem)] tracking-tight leading-none">Margins</h1>
          <p className="mt-2 text-sm text-warm-gray">One veil sold, one veil gifted. Plan what each order can contribute.</p>
        </div>
        <div className="flex gap-5 text-burgundy text-sm">
          <Link href="/admin/sourcing" className="flex items-center gap-1">Sourcing <ArrowUpRight size={16}/></Link>
          <Link href="/admin/purchasing" className="flex items-center gap-1">Purchasing <ArrowUpRight size={16}/></Link>
        </div>
      </header>
      <div className="flex flex-wrap gap-4 items-end rounded-2xl border border-border bg-paper p-4 sm:px-6">
        <label className="block grow basis-64 min-w-0 text-xs text-warm-gray">
          Catalog color
          <span className="mt-2 flex items-center gap-3">
            <span aria-hidden className="shrink-0 w-7 h-7 rounded-full border border-border shadow-inner" style={{ background: colorHexFor(row.color) }} />
            <select className="min-w-0 w-full h-11 rounded-xl bg-paper border border-border px-2 text-sm text-ink"
              value={id} disabled={busy} onChange={e => {
                if (edit && !window.confirm("Discard unsaved cost changes for this color?")) return;
                setId(e.target.value); setEdit(null); setTrial(null); setMessage("");
              }}>
              {rows.map(v => <option key={v.id} value={v.id}>{v.name} · {v.color} · {v.sku}{v.active ? "" : " · Inactive"}</option>)}
            </select>
          </span>
        </label>
        <div className="grow basis-48">
          <div className="flex justify-between items-center gap-1 flex-wrap text-xs text-warm-gray">
            <label htmlFor="trial">Trial price · USD</label>
            <button type="button" onClick={() => setTrial(null)} className="underline underline-offset-2 text-burgundy">
              Use catalog {money(row.price)}
            </button>
          </div>
          <input id="trial" className="mt-2 w-full border border-border h-11 rounded-xl px-3 font-medium"
            inputMode="decimal" maxLength={9} value={price} onChange={e => setTrial(e.target.value)}
            aria-invalid={!priceCents} />
        </div>
      </div>

      {requestedCollection && !sku && (
        <p className="text-sm">No active color matches the requested collection. Check the selected SKU before entering costs.</p>
      )}
      {quote && (
        <div className="flex justify-between flex-wrap gap-3 items-center rounded-xl bg-burgundy/5 p-4 text-sm">
          <p><span className="capitalize">{group}</span> trial · {quote.v.units} veils at {money(quote.v.price)} retail.
            {draft?.pendant && " " + pendantFinishes[draft.pendant] + " pendant."}
            {" "}Check the color and quoted rates before saving costs.</p>
          <button className="text-burgundy py-1 font-medium underline underline-offset-4" type="button"
            disabled={busy} onClick={() => {
              if (edit && !window.confirm("Replace unsaved cost changes with this sourcing trial?")) return;
              setEdit({ fields: fieldsFor(quote.costs), revision: card?.revision ?? 0 });
              setTrial((quote.v.price / 100).toFixed(2));
              setMessage("Sourcing trial loaded for this color. Review all costs before saving.");
            }}>
            Load sourcing trial
          </button>
        </div>
      )}
      {row.priceConflict && <p className="p-4 border border-border rounded-xl text-sm bg-paper">
        Checkout is paused for this color. The estimate uses the product price.{" "}
        <Link href={"/admin/products/" + encodeURIComponent(row.slug) + "/edit"} className="text-burgundy underline">Review the conflicting price</Link>
      </p>}
      <div className="grid gap-5 items-start grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),1fr))]">
        <form onSubmit={e => { e.preventDefault(); void save(); }} className="min-w-0 bg-paper border border-border rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-x-4 justify-between">
            <h2 className="text-[1.85rem] tracking-tight">Costs per order</h2>
            <span className="text-xs text-warm-gray">{edit ? "Unsaved changes" : card ? "Saved estimate" : demo ? "Example costs" : "New estimate"}</span>
          </div>
          <p className="text-xs leading-relaxed text-warm-gray mt-1 mb-4">
            {demo ? "Demo · Illustrative amounts. Saves stay in this browser." : "Private to owners. Enter zero for any cost that does not apply."}
          </p>
          {receipt && (
            <div className="mb-4 rounded-xl p-3 bg-burgundy/5 text-sm">
              <div className="text-warm-gray text-xs">Latest receipt · {receipt.po} · {receipt.date.slice(0, 10)}</div>
              <button type="button" disabled={busy} onClick={() => change("supply_cents", (receipt.cents / 100).toFixed(2))}
                className="text-burgundy underline underline-offset-2 mt-1">Use {money(receipt.cents)} for materials</button>
            </div>
          )}
          <fieldset disabled={busy} className="grid grid-cols-2 gap-x-4 gap-y-3">
            {keys.map(k => {
              const value = hundredths(fields[k]);
              const invalid = fields[k] !== "" && (value === null || (k.endsWith("_bps") && value >= 10000));
              return (
                <label key={k} className="min-w-0 text-xs flex flex-col justify-end gap-1.5 text-warm-gray">
                  {costFields[k]}
                  <span className="flex gap-1 items-center border border-border rounded-xl px-3 focus-within:border-burgundy">
                    <span aria-hidden>{k.endsWith("_bps") ? "%" : "$"}</span>
                    <input inputMode="decimal" maxLength={9} value={fields[k]} aria-invalid={invalid}
                      className="w-full min-w-0 h-11 text-base text-ink aria-invalid:text-red-600"
                      onChange={e => change(k, e.target.value)} />
                  </span>
                </label>
              );
            })}
          </fieldset>
          <div className="mt-6 flex gap-3 items-center flex-wrap">
            <button className="inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm bg-burgundy text-white disabled:opacity-50" disabled={busy || !values || (!edit && !!card)}>
              <Check size={16}/>{busy ? "Saving…" : "Save costs"}
            </button>
            <button type="button" disabled={busy} className="text-sm text-burgundy flex gap-1.5 items-center py-2"
              onClick={() => {
                if (demo && card && !edit) {
                  const next = { ...demoCards(snapshot()) };
                  delete next[id];
                  try { writeDemo(next); } catch { setMessage("Couldn’t reset this sample."); return; }
                }
                setEdit(null); setTrial(null); setMessage("");
              }}>
              <RotateCcw size={14}/>{edit ? "Discard changes" : demo ? "Reset sample" : "Reset price"}
            </button>
          </div>
          <p className="mt-3 text-xs text-warm-gray leading-relaxed" role="status">
            {message || (!values ? "Fill all fields with nonnegative amounts up to two decimals. The two percentages together must be under 100%." : "Only costs and rates are saved. Trial prices stay on this page.")}
          </p>
        </form>
        <Projection costs={values} price={priceCents} onTry={cents => setTrial((cents / 100).toFixed(2))} />
      </div>
    </div>
  );
}
