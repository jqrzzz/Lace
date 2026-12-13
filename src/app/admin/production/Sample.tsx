import { useState, type FormEvent } from "react";
import Link from "next/link";
import { canApprove, makeSpec, pricedTrial, productionAction, type Batch, type Quote, type Spec } from "@/lib/lace/production";
import { collections, examples, fabrics, fields, labels, projectRun, trialIssue, unit, type Collection, type Field } from "@/lib/lace/sourcing";
import { money } from "../margins/Projection";
import { useDraft } from "../sourcing/useDraft";
import { Estimate } from "./Estimate";
import PendantChoice from "../sourcing/PendantChoice";
import { Review } from "./Quality";
import type { Submit } from "./Production";
import s from "./Production.module.css";

const primaryFields: Field[] = ["units", "price", "gift", "width", "across", "length"];
const pendantFields: Field[] = ["lot", "tab", "tooling"];
const otherFields = fields.filter(key => !primaryFields.includes(key) && !pendantFields.includes(key));
const descriptions = {
  lace: "Lace per unit ($)", minimum: "Minimum units", inbound: "Freight + duty ($)", days: "Lead days",
};

function QuoteEditor({ spec, onChange, suppliers }: {
  spec: Spec; onChange: (value: Partial<Spec>) => void; suppliers: string[];
}) {
  const { quotes, trial, selected } = spec;
  const unitName = fabrics[trial.fabric].unit;
  function edit(index: number, changes: Partial<Quote>) {
    onChange({ quotes: quotes.map((q, i) => i === index ? { ...q, ...changes } : q) });
  }
  function remove(index: number) {
    if (!window.confirm("Remove this quote from the sample?")) return;
    const next = selected === null || index === selected ? null : selected > index ? selected - 1 : selected;
    onChange({ quotes: quotes.filter((_, i) => i !== index), selected: next });
  }
  function add() {
    onChange({ quotes: [...quotes, {
      supplier: "", lace: trial.lace, minimum: trial.minimum, inbound: trial.inbound, days: "", terms: "",
    }] });
  }
  return (
    <section className={s.box}>
      <h2>Fabric quotes</h2>
      <p>Compare the same fabric and usable width. Enter a rate per {unitName}. Estimates include whole lots, trim, embroidery and inbound shipping.</p>
      <datalist id="supplier-names">{suppliers.map(name => <option key={name} value={name} />)}</datalist>
      {quotes.map((quote, index) => {
        const plan = projectRun(spec.collection, pricedTrial(trial, quote));
        return (
          <fieldset className={s.quote} key={index}>
            <legend>Quote {index + 1}</legend>
            <div className={s.row}>
              <label>Supplier<input list="supplier-names" placeholder="Choose or type a maker" required maxLength={120} value={quote.supplier}
                onChange={e => edit(index, { supplier: e.target.value })} /></label>
              <button type="button" onClick={() => remove(index)}>Remove</button>
            </div>
            <div className={s.four}>
              {(Object.keys(descriptions) as Array<keyof typeof descriptions>).map(name => (
                <label key={name}>{descriptions[name]}
                  <input required value={quote[name]} maxLength={9} inputMode={name === "days" || name === "minimum" ? "numeric" : "decimal"}
                    onChange={e => edit(index, { [name]: e.target.value })} />
                </label>
              ))}
            </div>
            <label>Quote reference, expiry or terms<input maxLength={300} value={quote.terms} onChange={e => edit(index, { terms: e.target.value })} /></label>
            <label className={s.check}>
              <input type="radio" name="quote" checked={index === selected} onChange={() => onChange({ selected: index })} />
              {plan
                ? <span>Use this quote · <strong>{money(plan.landed)} landed</strong> · {money(plan.costs.supply_cents)} per veil · {(plan.sale.margin * 100).toFixed(1)}% contribution margin</span>
                : "Use this quote · check quoted rates"}
            </label>
          </fieldset>
        );
      })}
      <div className={s.row}>
        <button type="button" className={s.secondary} disabled={quotes.length >= 6} onClick={add}>Add quote</button>
        <Link href="/admin/purchasing">Supplier directory</Link>
      </div>
    </section>
  );
}

export default function Sample({ batch, submit, suppliers, onEdit }: { batch?: Batch; submit: Submit; suppliers: string[]; onEdit: () => void }) {
  const [spec, setSpec] = useState(() => batch?.spec ?? makeSpec("traveler"));
  const [message, setMessage] = useState("");
  const { collection, trial } = spec;
  const { draft } = useDraft(collection);
  const dirty = !batch || JSON.stringify(batch.spec) !== JSON.stringify(spec);
  function change(value: Partial<Spec>) {
    onEdit();
    setMessage("");
    setSpec(old => ({ ...old, ...value }));
  }
  function switchTrial(next: Collection, saved = false) {
    if ((batch || spec.quotes.length || JSON.stringify(trial) !== JSON.stringify(examples[collection])) &&
      !window.confirm("Replace all cost and cut assumptions and remove fabric quotes? Design notes stay.")) return;
    change({ collection: next, trial: { ...(saved && draft ? draft : examples[next]) }, quotes: [], selected: null });
  }
  function rates(keys: Field[]) {
    const captions = trial.pendant ? labels : { ...labels, lot: "Trims per lot", tab: "Price per trim lot" };
    return keys.map(k => (
      <label key={k}>{captions[k]} {unit(k, trial.fabric) && "(" + unit(k, trial.fabric) + ")"}
        <input inputMode="decimal" maxLength={9} value={trial[k]} required
          onChange={e => change({ trial: { ...trial, [k]: e.target.value } })} />
      </label>
    ));
  }
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!dirty) return;
    const result = productionAction.safeParse({ type: "save", id: batch?.id ?? crypto.randomUUID(), revision: batch?.revision ?? 0, spec });
    if (result.success) return submit(result.data);
    const issue = result.error.issues[0];
    const key = issue.path[1];
    setMessage(trialIssue(trial)?.message || (key === "quotes"
      ? "Supply a maker, positive rate, minimum and lead days for each quote. Use whole days and units."
      : "Check the design, quantities and rates. Use dollars with up to two decimals."));
  }
  return (
    <div className={s.layout}>
      <form className={s.stack} onSubmit={save}>
        <section className={s.box}>
          <h2>Design file</h2>
          <div className={s.two}>
            <label>Collection<select value={collection} onChange={e => switchTrial(e.target.value as Collection)}>
              {collections.map(key => <option key={key} value={key}>{key[0].toUpperCase() + key.slice(1)}</option>)}
            </select></label>
            <label>Style, city or color<input value={spec.title} required maxLength={100} placeholder="Manila · Dusty rose" onChange={e => change({ title: e.target.value })} /></label>
          </div>
          <label>Fabric and finish<input value={spec.material} required maxLength={250} placeholder="Lace, thread, base metal and plating" onChange={e => change({ material: e.target.value })} /></label>
          <label>Pattern or embroidery file reference<input value={spec.artwork} maxLength={160} placeholder="Private file name and revision" onChange={e => change({ artwork: e.target.value })} /></label>
          <label>Development notes<textarea rows={3} maxLength={1200} value={spec.notes} placeholder="Shoulder drape, pendant weight, attachment, testing and approvals" onChange={e => change({ notes: e.target.value })} /></label>
        </section>
        <section className={s.box}>
          <h2>Cut and cost assumptions</h2>
          <p>New samples begin with example rates. Edit them here, or save a trial in <Link href="/admin/sourcing">Sourcing</Link> and load it in this tab. Quoted rates override lace, minimum and freight.</p>
          {draft && <button type="button" className={s.secondary} onClick={() => switchTrial(collection, true)}>Load saved {collection} trial</button>}
          <label>Fabric unit<select value={trial.fabric} disabled={spec.quotes.length > 0}
            onChange={e => {
              const fabric = e.target.value === "yard" ? "yard" : "pack";
              change({ trial: { ...trial, fabric, minimum: "1", lace: fabrics[fabric].price } });
            }}>
            <option value="yard">{fabrics.yard.name}</option><option value="pack">{fabrics.pack.name}</option>
          </select></label>
          {spec.quotes.length > 0 && <p>To change units, remove quotes for the previous fabric.</p>}
          <div className={s.three}>{rates(primaryFields)}</div>
          <PendantChoice finish={trial.pendant} choose={pendant => {
            // Do not silently carry the price of a legacy trim into a pendant order.
            change({ trial: { ...trial, pendant, ...(!trial.pendant ? { lot: "", tab: "" } : {}) } });
          }} />
          {trial.pendant && <p>The $125 example for 50 pendants is a budget allowance. Use a written price for this finish and charge tooling once per run.</p>}
          <div className={s.three}>{rates(trial.pendant ? pendantFields : ["lot", "tab"])}</div>
          <details>
            <summary>Labor, trims, shipping and fees</summary>
            <div className={s.three}>{rates(otherFields.filter(key => collection === "traveler" || !["setup", "motif"].includes(key)))}</div>
          </details>
        </section>
        <QuoteEditor spec={spec} onChange={change} suppliers={suppliers} />
        {message && <p role="alert">{message}</p>}
        <div className={s.row}>
          <button type="submit" className={s.primary} disabled={!dirty}>Save sample</button>
          {dirty && <span>Save before approval.</span>}
        </div>
      </form>
      <div className={s.stack}>
        <Estimate spec={spec} />
        {batch && <Review batch={batch} submit={submit} ready={!dirty && canApprove(spec)} />}
      </div>
    </div>
  );
}
