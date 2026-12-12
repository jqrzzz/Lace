"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { adminFetchJSON } from "@/lib/admin-fetch";
import { applySample, parseSampleRows, sampleTasks } from "@/lib/studio/follow-ups-demo";
import { saveSample, snapshot, subscribe } from "../follow-ups/demoStore";
import { makeReminder, reasons, recentReminders, type RecentTask } from "./care";

const empty = () => null;
const labels = {todo: "To do", done: "Done", review: "In review", dismissed: "Dismissed"};

export default function Reminder({ id, demo, reason, today, initial }: {
  id: string; demo: boolean; reason: keyof typeof reasons; today: string; initial: RecentTask[] | null;
}) {
  const router = useRouter();
  const stored = useSyncExternalStore(subscribe, demo ? snapshot : empty, empty);
  const recent = demo ? recentReminders(parseSampleRows(stored, []),id) : initial;
  const request = useRef("");
  const [state,setState] = useState<"ready"|"busy"|"done">("ready");
  const [error,setError] = useState("");
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state !== "ready") return;
    const form = new FormData(e.currentTarget);
    request.current ||= crypto.randomUUID();
    const task = makeReminder(id,String(form.get("reason")),String(form.get("due")),request.current);
    if (!task) {setError("Check the reminder date and reason."); return;}
    setState("busy"); setError("");
    try {
      if (demo) {
        saveSample(applySample(parseSampleRows(snapshot(),sampleTasks(today)), task));
      } else {
        await adminFetchJSON("/api/admin/follow-ups", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(task)});
      }
      setState("done");
      if (!demo) router.refresh();
    } catch {setState("ready");setError("Couldn’t confirm the reminder. Check Follow-ups before trying again.");}
  }
  const input = "block border border-border rounded-lg bg-ivory text-ink mt-1 w-full min-w-0 p-2.5 text-base sm:text-sm";
  return (
    <section className="bg-paper rounded-2xl border border-border p-5 text-ink">
      <h2 className="text-2xl">Care reminder</h2>
      {state === "done" ? <p role="status" className="text-sm my-3">Added to your {demo ? "sample " : ""}to-do list. No message was sent.</p> :
        <form onSubmit={save} className="text-sm space-y-3 my-3" onChange={()=>{request.current="";}}>
          <p className="text-warm-gray">Add a private task with a link to this record. Contact details and messages stay here.</p>
          <label className="block">Reason
            <select className={input} name="reason" disabled={state==="busy"} defaultValue={reason}>
              {Object.entries(reasons).map(([value,text]) => <option key={value} value={value}>{text}</option>)}
            </select>
          </label>
          <label className="block">Due date (UTC)
            <input type="date" name="due" className={input} defaultValue={today} required disabled={state==="busy"} />
          </label>
          <button disabled={state==="busy"} className="bg-[#682839] text-white py-3 px-4 rounded-lg">
            {state==="busy" ? "Adding…" : "Add reminder"}
          </button>
          {error && <p role="alert">{error}</p>}
        </form>}
      {!recent ? <p role="alert" className="text-sm my-3">Recent tasks are unavailable. Check Follow-ups before adding a reminder.</p>
        : !!recent.length && <div className="my-4 text-sm">
          <h3 className="font-medium">Recently updated</h3>
          <ul className="divide-y divide-border-light">{recent.map(item =>
            <li key={item.id} className="py-2">
              <p>{item.title}</p>
              <p className="text-xs text-warm-gray mt-1">{labels[item.status]} · {item.status === "todo" && item.due_on
                ? "Due " + item.due_on : item.updated_at.slice(0,10)}</p>
            </li>)}</ul>
        </div>}
      <Link className="text-sm text-burgundy underline underline-offset-4" href="/admin/follow-ups">Open Follow-ups</Link>
    </section>
  );
}
