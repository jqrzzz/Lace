"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Download, RotateCcw } from "lucide-react";
import { FREE_SHIPPING_CENTS, STANDARD_SHIPPING_CENTS } from "@/lib/lace/delivery";
import {
  collections, examples, fabrics, fieldValue, labels, pendantFinishes, projectRun, trialIssue, unit,
  type Collection, type Field, type Run, type Trial,
} from "@/lib/lace/sourcing";
import { money } from "../margins/Projection";
import { download, quoteRequest, trialCSV } from "./download";
import { useDraft } from "./useDraft";
import References from "./References";
import PendantChoice from "./PendantChoice";

const scenarios = {
  essentials: ["Essentials", "shop/luz-detail", "Shoulder-length chalina in lightweight lace with a clean edge."],
  signature: ["Signature", "shop/rosa-detail", "Scalloped floral lace that frames the face and rests on the shoulders."],
  limited: ["Limited", "shop/esperanza-detail", "A smaller run with gold-toned lace and extra finishing time."],
  traveler: ["Traveler", "traveler/guadalajara", "Estimate one embroidered motif per veil. The city name goes on the keepsake card."],
};
const panels = ["Lace & yield", "Trim & labor", "Order costs"];
const link = "text-burgundy font-medium text-sm underline underline-offset-4";
const input = "min-w-0 h-11 w-full text-ink text-base";
const note = "text-[13px] leading-relaxed text-warm-gray";

function Scenario({ name, selected, edit, choose }: {
  name: Collection; selected: boolean; edit?: Trial; choose: () => void;
}) {
  const { draft } = useDraft(name);
  const run = projectRun(name, edit ?? draft ?? examples[name]);
  const [title, image] = scenarios[name];
  return (
    <button type="button" aria-pressed={selected} onClick={choose}
      className="flex text-left gap-3 items-center border rounded-xl p-3 bg-paper border-border aria-pressed:border-burgundy aria-pressed:ring-1 aria-pressed:ring-burgundy hover:border-burgundy">
      <Image alt="" src={"/images/" + image + ".webp"} width={48} height={58}
        className="hidden sm:block shrink-0 w-12 h-15 object-cover rounded-md" />
      <span>
        <span className="block font-medium text-sm">{title}</span>
        <span className="text-xs text-warm-gray">
          {run ? <>{"$" + run.v.price / 100} · {(run.sale.margin * 100).toFixed(1)}%<span className="sr-only"> margin</span></> : "Check inputs"}
        </span>
      </span>
    </button>
  );
}

function CashPlan({ run }: { run: Run }) {
  const { v, perSale, upfront, recoverAt } = run;
  const [sold, setSold] = useState(() => Math.ceil(v.units / 2));
  const balance = sold * perSale - upfront;
  return (
    <section className="mt-6 border-t border-border pt-5" aria-labelledby="cash-title">
      <h2 id="cash-title" className="text-3xl mb-2">Cash for this run</h2>
      <p className={note}>
        Budget <strong>{money(upfront)}</strong> for materials, labor and all packaging up front.
        {" "}{recoverAt === null ? "Even selling the entire run would leave a shortfall."
          : recoverAt === 0 ? "No upfront costs entered."
          : "You recover that outlay after " + recoverAt + (recoverAt === 1 ? " order." : " orders.")}
      </p>
      <label className="block mt-4 text-sm font-medium">
        {sold} of {v.units} sold
        <input type="range" className="block w-full accent-[#682839] h-10" min="0" max={v.units}
          value={sold} onChange={event => setSold(event.target.valueAsNumber)}
          aria-label="Veils sold" aria-valuetext={sold + " of " + v.units + " sold"} />
      </label>
      <dl className="space-y-1 text-sm">
        <div className="flex flex-wrap justify-between gap-2">
          <dt>Gift allowance for these sales</dt><dd>{money(sold * v.gift)}</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2 font-medium">
          <dt>{balance < 0 ? "Still to recover" : "Cash left after direct costs"}</dt><dd>{money(Math.abs(balance))}</dd>
        </div>
      </dl>
      <p className={note + " mt-2"}>One veil per order. Deduct postage, fees and one gift as each order sells. Unsold stock has no cash value in this view.</p>
    </section>
  );
}

function RunSheet({ run, trial, onTry }: { run: Run; trial: Trial; onTry: (value: string) => void }) {
  const { v, costs, sale } = run;
  const { recommended } = sale;
  const lines = [
    [run.laceCount + " × " + fabrics[trial.fabric].unit + " lace", run.fabric],
    [run.tabCount + " rosette pendants" + (trial.pendant ? " · " + pendantFinishes[trial.pendant] : ""), run.tabs],
    ...(v.tooling ? [["Pendant tooling", v.tooling] as const] : []),
    ...(run.stitching ? [["Motif embroidery + setup", run.stitching] as const] : []),
    ["Inbound freight + duty", v.inbound],
    ["Finishing labor", run.labor],
  ] as const;
  const perOrder = [
    ["Landed materials", costs.supply_cents],
    ["Finishing", costs.labor_cents],
    ["Packing + postage", v.pack + v.postage],
    ["Matched gift", v.gift],
    ["Card fee", sale.fee],
  ] as const;
  const rows = (entries: readonly (readonly [string, number])[]) => (
    <dl className="space-y-1.5 text-[13px]">
      {entries.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-x-2 flex-wrap">
          <dt className="text-warm-gray">{label}</dt><dd>{money(value)}</dd>
        </div>
      ))}
    </dl>
  );
  return (
    <div className="min-w-0 p-5 sm:p-6 rounded-2xl border border-border bg-paper">
      <h2 className="text-3xl mb-3">Making {v.units} {v.units === 1 ? "veil" : "veils"}</h2>
      {rows(lines)}
      <div className="flex justify-between flex-wrap gap-x-2 pt-3 mt-3 border-t border-border text-sm font-medium">
        <span>Materials + labor</span><span>{money(run.landed + run.labor)}</span>
      </div>
      <p className={note + " mt-1"}>
        Include the full lot and tooling costs in this run. Verify the example pendant budget with your maker. Allow another {money(v.units * v.gift)} for {v.units} delivered {v.units === 1 ? "gift" : "gifts"} if it sells out.
      </p>
      <h2 className="text-3xl mt-5 mb-2">One US order</h2>
      <div className="flex justify-between flex-wrap gap-x-2 text-sm mb-3">
        <span>Sale + {money(sale.shipping)} shipping</span><strong>{money(sale.received)}</strong>
      </div>
      {rows(perOrder)}
      <div className="flex justify-between flex-wrap gap-x-2 pt-3 mt-3 border-t border-border text-sm font-medium">
        <span>Contribution</span><span>{money(sale.contribution)}</span>
      </div>
      <div className="bg-cream rounded-xl my-3 p-3 text-sm flex flex-wrap items-center justify-between gap-2">
        <span>{sale.onTarget ? "Meets" : "Below"} your {v.goal / 100}% goal</span>
        {recommended && <button type="button" className={link} onClick={() => onTry((recommended / 100).toFixed(2))}>
          Try {money(recommended)}
        </button>}
      </div>
      <p className={note}>
        {sale.recommended ? "Suggested retail covers your goal even with free shipping." : "The suggested price exceeds the trial range."}
        {" "}Standard shipping is {money(STANDARD_SHIPPING_CENTS)} below {money(FREE_SHIPPING_CENTS)}.
        Contribution uses rounded unit costs and excludes taxes, overhead, discounts and returns.
      </p>
      <CashPlan key={v.units} run={run} />
    </div>
  );
}

export default function Sourcing() {
  const [collection, setCollection] = useState<Collection>("essentials");
  const [edits, setEdits] = useState<Partial<Record<Collection, Trial>>>({});
  const [panel, setPanel] = useState(0);
  const [message, setMessage] = useState("");
  const { draft, store } = useDraft(collection);
  const trial = edits[collection] ?? draft ?? examples[collection];
  const [name, , description] = scenarios[collection];
  const run = projectRun(collection, trial);
  const issue = run ? null : trialIssue(trial);
  const saved = draft && Object.keys(trial).every(k => trial[k as keyof Trial] === draft[k as keyof Trial]);

  function change(next: Partial<Trial>) {
    setMessage("");
    setEdits({ ...edits, [collection]: { ...trial, ...next } });
  }

  function reset() {
    if ((edits[collection] || draft) && !window.confirm("Reset this collection to example rates and remove its saved trial from this tab?")) return;
    if (draft && !store(null)) return setMessage("This tab couldn’t remove the saved trial.");
    setEdits({ ...edits, [collection]: undefined });
    setMessage("Example values restored.");
  }

  function controls(...keys: Field[]) {
    return (
      <div className="grid grid-cols-2 gap-x-3 sm:gap-x-5 gap-y-3">
        {keys.map(k => {
          const suffix = unit(k, trial.fabric);
          const bad = fieldValue(k, trial[k]) === null || issue?.key === k;
          return (
            <label className="flex flex-col justify-end gap-1.5 text-[13px] text-warm-gray" key={k}>
              {k === "lace" ? labels[k] + " per " + fabrics[trial.fabric].unit : labels[k]}
              <span className="flex items-center gap-1.5 border rounded-xl border-border px-3 focus-within:border-burgundy has-aria-invalid:border-burgundy">
                {suffix === "$" && <span>$</span>}
                <input className={input + " bg-transparent flex-1"} inputMode="decimal" maxLength={9} value={trial[k]}
                  aria-invalid={bad} onChange={e => change({ [k]: e.target.value })} />
                {suffix !== "$" && <span className="text-xs shrink-0">{suffix === "3 m pack" ? "packs" : suffix}</span>}
              </span>
            </label>
          );
        })}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 text-ink tabular-nums [overflow-wrap:anywhere]">
      <header className="flex flex-wrap gap-4 items-center justify-between">
        <div className="max-w-2xl">
          <h1 className="text-[clamp(2.25rem,4vw,3rem)] tracking-tight leading-none">Sourcing</h1>
          <p className={note + " mt-2"}>Plan one color or city at a time. Start with example rates in USD and replace them with quotes.
            Trials leave inventory, supplier orders and store prices unchanged.</p>
        </div>
        <nav aria-label="Related tools" className="flex flex-wrap gap-5 text-burgundy text-sm">
          {["Production", "Margins", "Purchasing"].map(item => <Link key={item} href={"/admin/" + item.toLowerCase()} className="flex gap-1 items-center">{item} <ArrowUpRight size={15} /></Link>)}
        </nav>
      </header>

      <h2 className="text-sm font-medium mb-2">Trial price and margin by collection</h2>
      <div role="group" aria-label="Collection" className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3">
        {collections.map(key => (
          <Scenario key={key} name={key} selected={collection === key} edit={edits[key]}
            choose={() => { setCollection(key); setMessage(""); }} />
        ))}
      </div>

      <div className="bg-linear-to-r from-[#461728] to-[#702e42] text-white p-4 sm:px-6 sm:py-5 rounded-2xl" role="status">
        {run ? (
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              ["Make cost per veil", money(run.costs.supply_cents + run.costs.labor_cents)],
              ["Left per order", money(run.sale.contribution)],
              ["Margin", (run.sale.margin * 100).toFixed(1) + "%"],
              ["Retail for goal", run.sale.recommended ? money(run.sale.recommended) : "Out of range"],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-[#f5d7b2]">{label}</dt>
                <dd className="text-xl sm:text-2xl font-medium tracking-tight mt-1">{value}</dd>
              </div>
            ))}
          </dl>
        ) : <p className="text-sm leading-relaxed">{issue?.message ?? "Reduce your per-veil materials or labor cost below $1 million."}</p>}
      </div>

      <div className="grid items-start gap-5 md:grid-cols-2">
        <section className="min-w-0 space-y-4 bg-paper p-5 sm:p-6 rounded-2xl border border-border">
          <div>
            <h2 className="text-3xl mb-1">{name}</h2>
            <p className={note}>{description}</p>
          </div>
          {controls("units", "price")}
          <div role="group" aria-label="Cost inputs" className="grid grid-cols-3 border-b border-border">
            {panels.map((label, i) => (
              <button key={label} type="button" aria-pressed={panel === i} onClick={() => setPanel(i)}
                className="text-[13px] text-warm-gray pb-2 border-b-2 border-transparent min-h-11 aria-pressed:border-burgundy aria-pressed:font-medium aria-pressed:text-burgundy">
                {label}
              </button>
            ))}
          </div>
          {panel === 0 && <>
            <label className="block text-[13px] text-warm-gray">Purchase format
              <select className={input + " bg-paper rounded-xl border border-border mt-1 px-2"} value={trial.fabric}
                onChange={e => {
                  const fabric = e.target.value as Trial["fabric"];
                  change({ fabric, lace: fabrics[fabric].price, minimum: "1" });
                }}>
                <option value="yard">{fabrics.yard.name}</option>
                <option value="pack">{fabrics.pack.name}</option>
              </select>
            </label>
            <p className={note}>Check the drape over the shoulders on a sample. The 20 × 30 in trial includes hems. Adjust the cut for fit and pattern repeat. Changing format resets the lace price and minimum.</p>
            {controls("lace", "minimum", "width", "loss", "across", "length")}
            {run && <p className={note + " bg-cream p-3 rounded-xl"}>
              {run.perRow} across × {run.rows} rows.
              {trial.fabric === "pack" && " " + run.rowsPerPack + " full rows fit each pack."}{" "}
              Need {run.needed}, buy {run.laceCount} {fabrics[trial.fabric].unit}{trial.fabric === "pack" && run.laceCount !== 1 ? "s" : ""} after minimums.
            </p>}
          </>}
          {panel === 1 && <>
            <PendantChoice finish={trial.pendant} choose={pendant => change({ pendant })} />
            <p className={note}>The $125 allowance for 50 pendants is a planning example. Replace it with the engraved lot price, add one-time tooling separately and count reinforcement and stitching in finishing time.</p>
            {controls("lot", "tab", "tooling")}
            {collection === "traveler" && controls("setup", "motif")}
            {controls("minutes", "wage", "inbound")}
            {run && <p className={note}>Buy {run.tabCount} {run.tabCount === 1 ? "pendant" : "pendants"}. {run.tabCount - run.v.units} left after this run.</p>}
          </>}
          {panel === 2 && <>
            <p className={note}>One paid veil funds one separate gift. Include the gift’s finished cost, packaging and delivery in its allowance.</p>
            {controls("pack", "postage", "gift", "fixed", "fee", "goal")}
          </>}
          {issue && <p className="text-sm text-burgundy">{issue.message}</p>}
          <div className="flex flex-wrap gap-x-4 gap-y-1 items-center pt-4 border-t border-border">
            <button type="button" disabled={!run || !!saved} className="text-sm px-4 py-3 bg-burgundy text-white rounded-xl disabled:opacity-60"
              onClick={() => setMessage(store(trial) ? "Trial saved in this tab." : "This tab cannot store a trial. Download the CSV instead.")}>
              {saved ? "Saved in this tab" : "Save trial in tab"}
            </button>
            <button type="button" className="text-sm inline-flex items-center gap-1.5 py-3 text-burgundy" onClick={reset}><RotateCcw size={15} />Reset</button>
          </div>
          <p role="status" className={note}>{message || "Save in this tab to keep values on reload. Sign out or close the tab to clear them."}{" "}
            {collection === "traveler" ? "Traveler has no retail SKU." : saved &&
              <Link href={"/admin/margins?collection=" + collection} className={link}>Review in Margins</Link>}
          </p>
          {run && <div className="flex gap-x-5 gap-y-1 flex-wrap">
            <button type="button" className={link + " inline-flex gap-1 items-center py-2"}
              onClick={() => download(collection + "-estimate.csv", trialCSV(collection, trial, run), "text/csv")}>
              <Download size={15} /> Private CSV
            </button>
            <button type="button" className={link + " inline-flex gap-1 items-center py-2"}
              onClick={() => download(collection + "-request.txt", quoteRequest(collection, trial, run), "text/plain")}>
              <Download size={15} /> Quote request
            </button>
            <p className={note}>The request leaves out prices and margins. Download it for review before contacting a supplier.</p>
          </div>}
        </section>
        {run && <RunSheet run={run} trial={trial} onTry={price => change({ price })} />}
      </div>
      <References />
    </div>
  );
}
