"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore, useTransition, type FormEvent } from "react";
import { CalendarDays, Check, CircleCheck, ClipboardList, Inbox, Plus, RotateCcw, Search } from "lucide-react";
import { adminFetchJSON } from "@/lib/admin-fetch";
import { historyLimit, parseStudioDraft, topics, type Decision, type FollowUp, type StudioDraft, type Topic } from "@/lib/studio/follow-ups-shared";
import { applySample, parseSampleRows } from "@/lib/studio/follow-ups-demo";
import styles from "./FollowUps.module.css";

const tabs = [
  ["review", "Needs review", Inbox],
  ["todo", "To do", ClipboardList],
  ["history", "History", CircleCheck],
] as const;
type Tab = typeof tabs[number][0];

const storageKey = "lace:follow-ups:demo:v1";
const empty = () => null;
let memory: string | undefined;
function subscribe(refresh: () => void) {
  window.addEventListener(storageKey, refresh);
  return () => window.removeEventListener(storageKey, refresh);
}
function snapshot() {
  if (memory !== undefined) return memory;
  try { return sessionStorage.getItem(storageKey); } catch { return null; }
}
function saveSample(rows: FollowUp[] | null) {
  memory = rows ? JSON.stringify(rows) : "";
  try {
    if (rows) sessionStorage.setItem(storageKey, memory);
    else sessionStorage.removeItem(storageKey);
  } catch { /* The example still works in memory. */ }
  window.dispatchEvent(new Event(storageKey));
}

const byDueDate = (a: FollowUp, b: FollowUp) =>
  (a.due_on ?? "z").localeCompare(b.due_on ?? "z") || a.created_at.localeCompare(b.created_at);
const format = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" });
const dateLabel = (date: string) => format.format(new Date(date));
const topicOptions = Object.entries(topics).map(([id, name]) => <option key={id} value={id}>{name}</option>);

export default function FollowUps({ demo, initial, today, start }: {
  demo: boolean; initial: FollowUp[]; today: string; start?: Topic;
}) {
  const router = useRouter();
  const raw = useSyncExternalStore(subscribe, demo ? snapshot : empty, empty);
  const rows = demo ? parseSampleRows(raw, initial) : initial;
  const groups = {
    review: rows.filter(r => r.status === "review").sort(byDueDate),
    todo: rows.filter(r => r.status === "todo").sort(byDueDate),
    history: rows.filter(r => r.status === "done" || r.status === "dismissed")
      .sort((a,b) => b.updated_at.localeCompare(a.updated_at)).slice(0, historyLimit),
  };
  const [tab, setTab] = useState<Tab>(start || !initial.some(r => r.status === "review") ? "todo" : "review");
  const [form, setForm] = useState(!!start);
  const [confirm, setConfirm] = useState("");
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, transition] = useTransition();
  const requestId = useRef("");
  const visible = groups[tab].filter(row => (!filter || row.topic === filter) &&
    (row.title + " " + row.details).toLowerCase().includes(query.trim().toLowerCase()));

  function clear() {
    setQuery(""); setFilter(""); setConfirm(""); setMessage(""); setError("");
  }
  function switchTab(target: Tab) {
    clear();
    setTab(target);
  }
  function change(input: StudioDraft | Decision) {
    if (busy) return;
    const create = "requestId" in input;
    setMessage(""); setError("");
    transition(async () => {
      try {
        let duplicate = false;
        if (demo) {
          saveSample(applySample(rows, input));
        } else {
          const response = await adminFetchJSON<{id: string; duplicate: boolean}>("/api/admin/follow-ups", {
            method: create ? "POST" : "PATCH",
            headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
          });
          duplicate = response.data.duplicate;
          router.refresh();
        }
        setConfirm("");
        if (create) {
          requestId.current = "";
          setForm(false);
          switchTab("todo");
          setMessage(duplicate ? "This follow-up was already saved." : "Task added to your list.");
        } else if (input.next === "todo") {
          setMessage("Accepted into To do. No other action was taken.");
        } else {
          setMessage(input.next === "done" ? "Task completed and moved to History." : "Dismissed and moved to History.");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn’t confirm this change. Refresh to check the queue.");
      }
    });
  }

  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    requestId.current ||= crypto.randomUUID();
    const draft = parseStudioDraft({ ...values, dueOn: values.dueOn || null, requestId: requestId.current });
    if (!draft) { setError("Choose a topic, add a title of at least three characters and enter plain text details."); return; }
    change(draft);
  }

  return (
    <div className={styles.board}>
      <header className={styles.line}>
        <div>
          <h1>Follow-ups</h1>
          <p>Review suggestions and keep track of your next steps.</p>
        </div>
        {!form && <button className={styles.primary} disabled={busy} onClick={() => {
          requestId.current = ""; clear(); setForm(true);
        }}><Plus size={16} /> New task</button>}
      </header>

      {demo && <div className={styles.demo}>
        <span>Sample tasks · Changes stay in this tab. Use fictional details.</span>
        <button disabled={busy} onClick={() => {
          if (!window.confirm("Reset your sample tasks and remove local changes?")) return;
          saveSample(null); switchTab("review"); setForm(false);
        }}><RotateCcw size={14} /> Reset demo</button>
      </div>}

      {form && <form className={styles.surface} onSubmit={add}>
        <h2>New task</h2>
        <p>This is a private reminder. No one will receive a message.</p>
        <fieldset className={styles.fields} disabled={busy}>
          <label>Topic<select name="topic" defaultValue={start ?? "other"}>{topicOptions}</select></label>
          <label>Due date · UTC (optional)<input name="dueOn" type="date" min="1000-01-01" max="9999-12-31" /></label>
          <label className={styles.full}>Task title<input name="title" required minLength={3} maxLength={100} /></label>
          <label className={styles.full}>Details<textarea name="details" required rows={3} maxLength={1000} /></label>
          <div className={styles.actions}>
            <button className={styles.primary}>{busy ? "Saving…" : "Save task"}</button>
            <button type="button" onClick={() => { setForm(false); setError(""); }}>Cancel</button>
          </div>
        </fieldset>
      </form>}

      {error && <p role="alert" className={styles.notice}>{error}</p>}
      {message && <p role="status" className={styles.notice}>{message}</p>}

      <div className={styles.tabs} role="group" aria-label="Task status">
        {tabs.map(([key, name, Icon]) =>
          <button key={key} aria-pressed={tab === key} disabled={busy} onClick={() => switchTab(key)}>
            <Icon size={18} /> <span>{name}</span> <strong>{groups[key].length}</strong>
          </button>
        )}
      </div>
      <section className={styles.surface} aria-label="Task list" aria-busy={busy}>
        <div className={styles.line}>
          <div className={styles.search}>
            <Search size={16} />
            <input type="search" aria-label="Search tasks" placeholder="Search tasks" value={query}
              onChange={e => { setQuery(e.target.value); setConfirm(""); }} />
          </div>
          <select value={filter} aria-label="Filter by topic" onChange={e => { setFilter(e.target.value); setConfirm(""); }}>
            <option value="">All topics</option>
            {topicOptions}
          </select>
        </div>
        <p className={styles.note}>
          {tab === "review" && <>Suggestions from <Link href="/admin/connections">connected apps</Link> are unverified. Accepting one only adds it to your list.</>}
          {tab === "todo" && "Your tasks are ordered by due date in UTC. Mark each one complete after you finish it."}
          {tab === "history" && "Showing up to " + historyLimit + " recently completed or dismissed tasks."}
        </p>
        {visible.map(row => {
          const decide = (next: Decision["next"]) => change({ id: row.id, revision: row.revision, next });
          return (
            <article className={styles.task} key={row.id} aria-label={row.title}>
              <div className={styles.meta}>
                <span>{topics[row.topic]}</span>
                <span>{row.source === "owner" ? "Added by you" : demo ? "ChatGPT sample" : "Connected app"}</span>
                <span>{dateLabel(row.created_at)}</span>
              </div>
              <h3>{row.title}</h3>
              <p>{row.details}</p>
              <div className={styles.line}>
                {tab === "history"
                  ? <span>{row.status === "done" ? "Completed" : "Dismissed"} · {dateLabel(row.updated_at)}</span>
                  : <>
                    <span className={styles.due} data-soon={row.due_on && row.due_on <= today}>
                      <CalendarDays size={15} />
                      {!row.due_on ? "No due date" : row.due_on === today ? "Due today" :
                        (row.due_on < today ? "Overdue · " : "Due ") + dateLabel(row.due_on)}
                    </span>
                    <div className={styles.actions}>
                      {confirm === row.id ? <>
                        <button className={styles.primary} disabled={busy || form} onClick={() => decide("dismissed")}>Confirm dismissal</button>
                        <button disabled={busy} onClick={() => setConfirm("")}>Cancel</button>
                      </> : <>
                        <button disabled={busy || form} className={styles.primary} onClick={() => decide(tab === "review" ? "todo" : "done")}>
                          <Check size={15} />{tab === "review" ? "Accept task" : "Mark complete"}
                        </button>
                        <button disabled={busy || form} onClick={() => setConfirm(row.id)}>Dismiss</button>
                      </>}
                    </div>
                  </>}
              </div>
            </article>
          );
        })}
        {!visible.length && <div className={styles.blank}>
          {filter || query ? <><p>No matching tasks.</p><button onClick={clear}>Clear filters</button></> :
            <p>{tab === "review" ? "No suggestions awaiting review." : tab === "todo" ? "No open tasks." : "Your completed and dismissed tasks will appear here."}</p>}
        </div>}
      </section>
    </div>
  );
}
