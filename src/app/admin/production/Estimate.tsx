import { forecast, pricedTrial, type Spec } from "@/lib/lace/production";
import { fabrics, pendantFinishes, projectRun } from "@/lib/lace/sourcing";
import { money } from "../margins/Projection";
import s from "./Production.module.css";

function Comparison({ spec }: { spec: Spec }) {
  if (spec.quotes.length < 2) return null;
  return (
    <table className={s.compare}>
      <caption>Fabric quote comparison</caption>
      <thead><tr><th>Maker</th><th>Days</th><th>Landed</th></tr></thead>
      <tbody>
        {spec.quotes.map((q, i) => {
          const estimate = projectRun(spec.collection, pricedTrial(spec.trial, q));
          return <tr key={i}>
            <th scope="row">{q.supplier || "Quote " + (i + 1)}{i === spec.selected && <small>Chosen</small>}</th>
            <td>{q.days || "—"}</td><td>{estimate ? money(estimate.landed) : "—"}</td>
          </tr>;
        })}
      </tbody>
    </table>
  );
}

export function Estimate({ spec, locked = false }: { spec: Spec; locked?: boolean }) {
  const run = forecast(spec);
  const quote = spec.selected === null ? undefined : spec.quotes[spec.selected];
  return (
    <aside className={s.box}>
      <h2>Batch forecast</h2>
      {locked && <div className={s.summary}>
        <strong>{spec.material}</strong>
        <p>{spec.artwork || "No artwork reference"}</p><p>{spec.notes}</p>
      </div>}
      {run ? <>
        <p>{quote ? quote.supplier + " · " + quote.days + " days" : "Sourcing assumptions · no quote selected"}</p>
        {quote?.terms && <p>{quote.terms}</p>}
        <Comparison spec={spec} />
        <div className={s.banner}>
          <span>Production + packaging</span><strong>{money(run.upfront)}</strong>
          <p>{run.v.units} veils · {money(run.v.price)} retail each</p>
        </div>
        <dl>
          <div><dt>Cut · across × along</dt><dd>{run.v.across} × {run.v.length} in</dd></div>
          <div><dt>Cut allowance</dt><dd>{run.needed} × {fabrics[spec.trial.fabric].unit}</dd></div>
          <div><dt>Lace · {run.laceCount} × {fabrics[spec.trial.fabric].unit}</dt><dd>{money(run.fabric)}</dd></div>
          <div><dt>{spec.trial.pendant ? pendantFinishes[spec.trial.pendant] + " pendants" : "Original trims"} · {run.tabCount}</dt><dd>{money(run.tabs)}</dd></div>
          {run.v.tooling > 0 && <div><dt>Pendant tooling</dt><dd>{money(run.v.tooling)}</dd></div>}
          <div><dt>Freight and duty</dt><dd>{money(run.v.inbound)}</dd></div>
          {run.stitching > 0 && <div><dt>Embroidery + setup</dt><dd>{money(run.stitching)}</dd></div>}
          <div><dt>Labor</dt><dd>{money(run.labor)}</dd></div>
          <div><dt>All packaging</dt><dd>{money(run.v.units * run.v.pack)}</dd></div>
        </dl>
        <h3>At full sell-through</h3>
        <dl>
          <div><dt>Delivered gifts · {run.v.units}</dt><dd>{money(run.v.units * run.v.gift)}</dd></div>
          <div><dt>Postage + card fees</dt><dd>{money(run.v.units * (run.v.postage + run.sale.fee))}</dd></div>
          <div><dt>Cash after direct costs</dt><dd>{money(run.sellout)}</dd></div>
        </dl>
        {spec.trial.pendant && <p>Confirm the pendant rate and any tooling separately from the lace quote.</p>}
        <p>Assumes a single veil per US order, {money(run.sale.shipping)} shipping collected and {money(run.v.gift)} for the matched gift. Excludes tax, returns, discounts and overhead.</p>
      </> : <p role="status">Check fabric dimensions, rates and quantities to see the forecast.</p>}
    </aside>
  );
}
