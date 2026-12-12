"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { adminFetchJSON } from "@/lib/admin-fetch";
import { batchRecord, stages, updateSample, type Action, type Batch } from "@/lib/lace/production";
import { getDemoSnapshot, readPurchasingDemo } from "@/lib/lace/purchasing-demo";
import Sample from "./Sample";
import { Inspection, Release } from "./Quality";
import { Estimate } from "./Estimate";
import s from "./Production.module.css";

const key = "lace:production:demo:v1";
const read = () => {
  try { return sessionStorage.getItem(key); } catch { return null; }
};
const blank = () => null;
function listen(callback: () => void) {
  const events = [key, "lace:purchasing-demo", "storage"];
  for (const event of events) window.addEventListener(event, callback);
  return () => { for (const event of events) window.removeEventListener(event, callback); };
}

function restore(snapshot: string | null, initial: Batch[]) {
  if (snapshot === null) return initial;
  try {
    const data = batchRecord.array().parse(JSON.parse(snapshot));
    if (new Set(data.map(item => item.id)).size === data.length) return data;
  } catch { /* A bad demo must not overwrite another run. */ }
  return null;
}

const messages: Record<Action["type"], string> = {
  save: "Sample saved. Review the physical sample before you approve it.",
  approve: "Sample approved. The design and quote are locked.",
  revise: "Approval withdrawn. Save and approve the revised sample before starting.",
  start: "Production recorded. Inspect each piece before closing the batch.",
  inspect: "Inspection recorded. Reconcile accepted stock separately.",
  cancel: "Batch cancelled. The record stays in the register.",
};

export type Submit = (action: Action) => Promise<void>;
type Props = { demo: boolean; batches: Batch[]; suppliers: string[] };

export default function Production({ demo, batches, suppliers }: Props) {
  const [live, setLive] = useState(batches);
  const snapshot = useSyncExternalStore(listen, demo ? read : blank, blank);
  const purchases = useSyncExternalStore(listen, demo ? getDemoSnapshot : blank, blank);
  const names = useMemo(() => demo && purchases
    ? readPurchasingDemo([], purchases).suppliers.map(item => item.name) : suppliers, [demo, purchases, suppliers]);
  const records = useMemo(() => demo ? restore(snapshot, batches) : live, [demo, snapshot, batches, live]);
  const [selection, setSelection] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const changed = useRef(false);
  const saveLock = useRef(false);
  const feedback = useRef<HTMLDivElement>(null);
  const active = selection === null ? records?.[0] : records?.find(batch => batch.id === selection);

  function choose(id: string) {
    if (changed.current && !window.confirm("Discard the unsaved changes to this batch?")) return;
    changed.current = false;
    setSelection(id);
    setNotice("");
    setError("");
  }

  function resetDemo() {
    if (!demo || !window.confirm("Reset the production examples? This clears only demo batches in this tab.")) return;
    try {
      sessionStorage.removeItem(key);
      window.location.reload();
    } catch {
      setError("Tab storage is unavailable.");
    }
  }

  async function submit(action: Action) {
    if (saveLock.current || !records) return;
    saveLock.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      let next: Batch;
      if (demo) {
        const saved = restore(read(), batches);
        const result = saved && updateSample(saved, action);
        if (!result) throw new Error("The batch changed or has invalid values. Reload and check it.");
        try {
          sessionStorage.setItem(key, JSON.stringify([result, ...saved.filter(row => row.id !== result.id)]));
          window.dispatchEvent(new Event(key));
        } catch { throw new Error("Enable tab storage to save this example."); }
        next = result;
      } else {
        const { data } = await adminFetchJSON<Batch>("/api/admin/production", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(action),
        });
        next = data;
        setLive([next, ...records.filter(row => row.id !== next.id)]);
      }
      changed.current = false;
      setSelection(next.id);
      setNotice(messages[action.type]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t save. Reload to check the register.");
    } finally {
      saveLock.current = false;
      setBusy(false);
      requestAnimationFrame(() => feedback.current?.scrollIntoView({ block: "nearest" }));
    }
  }

  return (
    <div className={s.page}>
      <header>
        <div><h1>Production</h1><p>From a fabric sample to an inspected batch. This register never changes stock, places an order or sends a message.</p></div>
        <nav aria-label="Related tools">
          <Link href="/admin/sourcing">Sourcing</Link>
          <Link href="/admin/purchasing">Purchasing</Link>
          <Link href="/admin/inventory">Inventory</Link>
        </nav>
      </header>
      {demo && <div className={s.demo}>Examples only · Batch edits stay in this tab. Use fictional details.
        <button onClick={resetDemo}>Reset examples</button>
      </div>}
      {records && <div className={s.choose}>
        <label>Batch register · {records.length}
          <select disabled={busy} value={active?.id ?? ""} onChange={e => choose(e.target.value)}>
            <option value="">New sample</option>
            {records.map(row => <option key={row.id} value={row.id}>{row.spec.title} · {stages[row.stage]} · {row.id.slice(0, 8)}</option>)}
          </select>
        </label>
        <button className={s.primary} onClick={() => choose("")} disabled={busy || !active}>New sample</button>
      </div>}
      <div ref={feedback} className={s.feedback}>
        {notice && <p role="status">{notice}</p>}
        {(error || !records) && <p role="alert">{error || "Can’t read the stored demo. Reset the examples to start again."}</p>}
      </div>
      {records && <fieldset disabled={busy} className={s.workspace} key={active?.id + ":" + active?.revision}
        onChangeCapture={() => { changed.current = true; setNotice(""); }}>
        {active && <div className={s.heading}>
          <Image width={96} height={90} alt="" src={active.spec.collection === "traveler" ? "/images/story/stitching.webp" : "/images/story/lace.webp"} />
          <div>
            <span>{stages[active.stage]} · {active.spec.collection} · Revision {active.revision}</span>
            <h2>{active.spec.title}</h2>
            <p>Updated {active.updated_at.slice(0, 10)} UTC · Batch {active.id.slice(0, 8)}</p>
          </div>
        </div>}
        {!active || active.stage === "sample"
          ? <Sample batch={active} suppliers={names} submit={submit} onEdit={() => { changed.current = true; setNotice(""); }} />
          : <div className={s.layout}>
              <div className={s.stack}>
                {active.stage === "cutting" || active.stage === "inspected"
                  ? <Inspection batch={active} submit={submit} />
                  : <Release batch={active} submit={submit} />}
              </div>
              <Estimate spec={active.spec} locked />
            </div>}
      </fieldset>}
    </div>
  );
}
