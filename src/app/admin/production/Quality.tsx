import Link from "next/link";
import { useState, type FormEvent } from "react";
import { forecast, inspectionTotals, type Batch } from "@/lib/lace/production";
import { fabrics, pendantFinishes } from "@/lib/lace/sourcing";
import { money } from "../margins/Projection";
import type { Submit } from "./Production";
import s from "./Production.module.css";

type Workflow = { batch: Batch; submit: Submit };

function Cancel({ batch, submit }: Workflow) {
  return <button type="button" onClick={() => {
    if (window.confirm("Cancel this batch permanently? The record will remain in Production.")) {
      submit({ type: "cancel", id: batch.id, revision: batch.revision });
    }
  }}>Cancel batch</button>;
}

export function Review({ batch, ready, submit }: Workflow & { ready: boolean }) {
  const finish = batch.spec.trial.pendant;
  return (
    <form className={s.box} onSubmit={event => {
      event.preventDefault();
      if (ready) submit({ type: "approve", id: batch.id, revision: batch.revision, wash: true, finish: true, design: true });
    }}>
      <h2>Sample review</h2>
      {ready ? <>
        <p>Confirm these checks on the physical sample. Approval locks your selected quote and design.</p>
        {finish ? <>
          <p>19 mm rosette · {pendantFinishes[finish]}. Record the weight in grams and test results in development notes or the sample file. Verify the metal and attachment quote with the maker.</p>
          <label className={s.check}><input required type="checkbox" />Base metal, plating and skin-contact documentation reviewed. The lace rests on the shoulders without sagging under the weight of the pendant.</label>
          <label className={s.check}><input required type="checkbox" />Both eyelets are smooth and stitched flush to the reinforced hem. Pull, snag and wash tests passed without loosening, tarnish or color transfer.</label>
          <label className={s.check}><input required type="checkbox" />Color, seams, rosette engraving and any embroidered motif match the sample file. The lace is free of lettering.</label>
        </> : <>
          <label className={s.check}><input required type="checkbox" />Material, drape and seams checked</label>
          <label className={s.check}><input required type="checkbox" />Wash and snag tests passed</label>
          <label className={s.check}><input required type="checkbox" />Color, original trim and artwork approved</label>
        </>}
        <button type="submit" className={s.primary}>Approve sample</button>
      </> : <p>Save a sample with a selected quote before approval. Traveler samples also require the embroidery file reference.</p>}
      <Cancel batch={batch} submit={submit} />
    </form>
  );
}

export function Release({ batch, submit }: Workflow) {
  const { id, revision } = batch;
  return (
    <section className={s.box}>
      {batch.stage === "cancelled" ? <>
        <h2>Cancelled</h2>
        <p>This batch is closed. Create a new sample to begin another run.</p>
      </> : <>
        <h2>Ready to cut</h2>
        <p>Fabric, seams, wash, drape, color and artwork checks passed. Confirm the quote and supplies with the maker before recording the start.</p>
        <div className={s.row}>
          <button className={s.primary} onClick={() => {
            if (window.confirm("Record production as started? After this, the approved batch can only be closed by inspection.")) {
              submit({ type: "start", id, revision });
            }
          }}>Record start</button>
          <button onClick={() => submit({ type: "revise", id, revision })}>Withdraw approval</button>
          <Cancel batch={batch} submit={submit} />
        </div>
      </>}
    </section>
  );
}

export function Inspection({ batch, submit }: Workflow) {
  const [issue, setIssue] = useState("");
  const { spec, inspection } = batch;
  const run = forecast(spec)!;
  const unit = fabrics[spec.trial.fabric].unit;
  const qty = run.v.units;
  const trim = spec.trial.pendant ? "pendant" : "trim";
  if (inspection) {
    const i = inspection;
    const { extra, saleableCash } = inspectionTotals(run, i);
    return (
      <section className={s.box}>
        <h2>Inspection complete</h2>
        <p>{i.notes}</p>
        <dl>
          <div><dt>Accepted / planned</dt><dd>{i.passed} / {qty}</dd></div>
          <div><dt>Rejected</dt><dd>{i.rejected}</dd></div>
          <div><dt>Lace used / ordered · {unit}</dt><dd>{i.used} / {run.laceCount}</dd></div>
          <div><dt>{spec.trial.pendant ? "Pendants" : "Trims"} used / ordered</dt><dd>{i.tabs} / {run.tabCount}</dd></div>
          <div><dt>Extra materials at quoted rates</dt><dd>{money(extra)}</dd></div>
          <div><dt>Revised cash at sell-through</dt><dd>{money(saleableCash)}</dd></div>
        </dl>
        <p>Assumes accepted units sell, rejected units generate no proceeds and the original labor charge holds. Extra lace uses whole units and {trim}s use whole lots. Confirm repeat minimums, additional freight and fees separately.</p>
        <Link href="/admin/inventory">Reconcile accepted pieces in Inventory</Link>
      </section>
    );
  }
  function inspect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const passed = Number(values.get("passed"));
    if (Number(values.get("tabs")) < passed) return setIssue("Record at least one " + trim + " for each accepted piece.");
    if (!String(values.get("notes")).trim()) return setIssue("Record the inspection findings.");
    setIssue("");
    if (window.confirm("Close this batch with " + passed + " accepted and " + (qty - passed) + " rejected? You can’t edit a completed inspection.")) {
      submit({
        type: "inspect", id: batch.id, revision: batch.revision,
        inspection: { passed, rejected: qty - passed, tabs: Number(values.get("tabs")), used: Number(values.get("used")),
          notes: String(values.get("notes")).trim(), checked: true },
      });
    }
  }
  return (
    <form className={s.box} onSubmit={inspect}>
      <h2>Inspect {qty} pieces</h2>
      <p>Wait until rework is finished. Record whole fabric units opened, rounding fractional yards up. Plan for {run.laceCount} × {unit} and {run.tabCount} {trim}s including any extras.</p>
      <div className={s.three}>
        <label>Used ({unit})<input type="number" inputMode="numeric" min="1" required max="9999999" name="used" /></label>
        <label>{spec.trial.pendant ? "Pendants" : "Trims"} used<input type="number" inputMode="numeric" min="0" required max="99999" name="tabs" /></label>
        <label>Accepted<input type="number" inputMode="numeric" min="0" max={qty} required name="passed" /></label>
      </div>
      <p>Every accepted veil needs a {trim}. The remaining pieces count as rejected.</p>
      <label>Inspection and defects<textarea required maxLength={600} name="notes" rows={4} /></label>
      <label className={s.check}><input type="checkbox" required />I checked dimensions, stitching, secure {trim} attachment and final counts.</label>
      {issue && <p role="alert">{issue}</p>}
      <button className={s.primary}>Close inspection</button>
    </form>
  );
}
