"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { adminFetchJSON } from "@/lib/admin-fetch";
import {
  art, calendarDays, channels, compose, destination, handoff, lines, parseCampaign, readSample, stageNames,
  validChange, type Campaign, type Channel, type Line, type Stage,
} from "@/lib/lace/marketing";
import type { Locale } from "@/lib/i18n";
import s from "./Calendar.module.css";

type Props = { today: string; initial: Campaign[]; demo: boolean };
const key = "lace:campaigns:demo:v1";
const empty = () => null;
const subscribe = () => () => {};
function snapshot() {
  try { return sessionStorage.getItem(key); } catch { return null; }
}

// Keep the server render deterministic. User-authored live copy never goes
// to sessionStorage and the disconnected sample never calls the live API.
export default function Calendar(props: Props) {
  const saved = useSyncExternalStore(subscribe, props.demo ? snapshot : empty, empty);
  return <Workspace {...props} key={saved ? "resume" : "initial"} initial={readSample(saved, props.initial)} />;
}

const fullDate = new Intl.DateTimeFormat("en-US", {month:"short", day:"numeric", year:"numeric", timeZone:"UTC"});
const monthLabel = new Intl.DateTimeFormat("en-US", {month:"long", year:"numeric", timeZone:"UTC"});
const dayLabel = (day: string) => fullDate.format(new Date(day));
const sort = (rows: Campaign[]) => [...rows].sort((a,b) => a.planned_on.localeCompare(b.planned_on) || a.id.localeCompare(b.id));
const fresh = (date: string) => compose("", date, "Essentials", "Email");
const locales = ["en", "es"] as const;

function Workspace({ initial, demo, today }: Props) {
  const [rows, setRows] = useState(() => sort(initial));
  const [item, setItem] = useState(() => rows.find(r => r.stage !== "archived" && r.planned_on >= today)
    ?? rows.find(r => r.stage !== "archived") ?? fresh(today));
  const [dirty, setDirty] = useState(false);
  const [month, setMonth] = useState(item.planned_on.slice(0,7));
  const [lang, setLang] = useState<Locale>("en");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [archived, setArchived] = useState(false);
  const pendingId = useRef("");
  const editor = useRef<HTMLElement>(null);

  const visible = rows.filter(row => row.planned_on.startsWith(month) && (row.stage === "archived") === archived);
  const editing = item.stage === "draft";
  const approved = item.stage === "approved";
  const email = item.channel === "Email";
  const title = lang === "en" ? "en_title" : "es_title";
  const body = lang === "en" ? "en_body" : "es_body";

  function reset() {
    setError("");
    setStatus("");
    setReviewed(false);
  }

  function select(next: Campaign) {
    if (saving || (dirty && !confirm("Discard unsaved changes?"))) return;
    reset();
    setLang("en");
    setItem(next);
    setMonth(next.planned_on.slice(0,7));
    setArchived(next.stage === "archived");
    setDirty(false);
    pendingId.current = "";
    if (window.matchMedia("(max-width: 1080px)").matches) editor.current?.scrollIntoView({block:"start"});
  }

  function change(patch: Partial<Campaign>) {
    reset();
    setDirty(true);
    setItem({...item,...patch});
  }

  function template(collection: Line, channel: Channel) {
    const previous = compose("",item.planned_on,item.collection,item.channel);
    const customized = (["en_body","es_body","en_title","es_title"] as const).some(k => previous[k] !== item[k]);
    if (customized && !confirm("Replace the text in both languages with this template?")) return;
    change({...compose(item.id,item.planned_on,collection,channel),revision:item.revision});
  }

  async function save(stage: Stage) {
    if (saving || (stage === "approved" && !reviewed)) return;
    setError(""); setStatus("");
    const next = parseCampaign({...item, stage, id:item.id || (pendingId.current ||= crypto.randomUUID())});
    if (!next) {
      setError("Use a calendar date, titles of 3–120 characters and both messages of 10–3,000 characters. Leave out HTML, links, contact details and keys.");
      return;
    }
    if (!validChange(rows.find(row => row.id === next.id), next)) {
      setError("Save your draft before changing its review status.");
      return;
    }
    setSaving(true);
    try {
      const updated = {...next, revision:next.revision+1};
      const all = sort([...rows.filter(row => row.id !== next.id), updated]);
      if (demo) {
        try { sessionStorage.setItem(key,JSON.stringify(all)); }
        catch { setError("Allow tab storage to save demo campaigns."); return; }
      } else {
        const {data} = await adminFetchJSON<{id:string; revision:number}>("/api/admin/marketing", {
          method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(next),
        });
        if (data.id !== updated.id || data.revision !== updated.revision) throw new Error("Reload the calendar to check this change.");
      }
      setRows(all);
      setItem(updated);
      setDirty(false);
      setMonth(updated.planned_on.slice(0,7));
      setArchived(stage === "archived");
      setReviewed(false);
      pendingId.current = "";
      setStatus(stage === "approved" ? "Both versions approved. Nothing has been sent." : stageNames[stage] + " saved.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "The save could not be confirmed.");
    } finally { setSaving(false); }
  }

  function monthStep(step: number) {
    const date = new Date(month+"-01");
    date.setUTCMonth(date.getUTCMonth()+step);
    if (date.getUTCFullYear() >= 1000 && date.getUTCFullYear() <= 9999) setMonth(date.toISOString().slice(0,7));
  }

  async function copy(language: Locale) {
    setError(""); setStatus("");
    try {
      await navigator.clipboard.writeText(handoff(item,language));
      setStatus((language === "es" ? "Spanish" : "English") + " copy and storefront link copied.");
    } catch {
      setError("Clipboard unavailable. Download the text file to copy from it.");
    }
  }

  function download() {
    const text = locales.map(language => handoff(item,language)).join("\n\n─────\n\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text],{type:"text/plain;charset=UTF-8"}));
    a.download = item.planned_on+"-"+item.collection.toLowerCase()+"-"+item.channel.toLowerCase()+".txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href),1000);
  }

  return (
    <div className={s.page}>
      <header className={s.header}>
        <div>
          <p className={s.kicker}>Studio · Marketing</p>
          <h1>Campaign calendar</h1>
          <p>Plan a launch in English and Mexican Spanish. Dates are reminders only. Nothing sends automatically.</p>
          {demo && <p className={s.demo}>Sample calendar · Changes stay in this tab.</p>}
        </div>
        <button className={s.primary} disabled={saving} onClick={() => select(fresh(month === today.slice(0,7) ? today : month+"-01"))}>New campaign</button>
      </header>

      <div className={s.work}>
        <section aria-label="Calendar and agenda" className={s.calendar}>
          <div className={s.month}>
            <button aria-label="Previous month" onClick={() => monthStep(-1)}>‹</button>
            <h2>{monthLabel.format(new Date(month+"-01"))}</h2>
            <button aria-label="Next month" onClick={() => monthStep(1)}>›</button>
          </div>
          <div className={s.days}>
            {["Su","Mo","Tu","We","Th","Fr","Sa"].map(day => <span key={day}>{day}</span>)}
            {calendarDays(month).map((day,i) => {
              if (!day) return <span key={i} />;
              const entries = visible.filter(row => row.planned_on === day);
              return <button key={day} aria-label={dayLabel(day)+(entries.length ? " · "+entries.length+" planned" : " · New campaign")}
                aria-current={today===day ? "date" : undefined} aria-pressed={day === item.planned_on}
                onClick={() => select(entries[0] ?? fresh(day))}>
                {Number(day.slice(-2))}
                <span>{entries.slice(0,3).map(entry => <i key={entry.id} data-stage={entry.stage} />)}</span>
              </button>;
            })}
          </div>
          <div className={s.toggles}>
            <button onClick={() => setMonth(today.slice(0,7))}>This month</button>
            <button onClick={() => setArchived(!archived)}>{archived ? "Show active plans" : "View archive"}</button>
          </div>
          <div className={s.row}><h3>{archived ? "Archived" : "Planned"} · {visible.length}</h3>
            <label className={s.jump}>Jump to
              <input type="month" aria-label="Calendar month" value={month} min="1000-01" max="9999-12"
                onChange={e=>{if (/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(e.target.value)) setMonth(e.target.value);}} />
            </label>
          </div>
          {!visible.length && <p>{archived ? "No archived plans for this month." : "Choose a date to start writing."}</p>}
          {visible.map(row => <button key={row.id} className={s.entry} aria-pressed={row.id===item.id} onClick={()=>select(row)}>
            <span className={s.date}>{row.planned_on.slice(-2)}</span>
            <span><strong>{row.en_title}</strong><small>{row.collection} · {row.channel} · {stageNames[row.stage]}</small></span>
          </button>)}
        </section>

        <section className={s.editor} ref={editor} aria-label="Campaign editor">
          <header className={s.preview}>
            <Image src={art[item.collection]} alt="" width={94} height={104} unoptimized />
            <div>
              <p className={s.kicker}>{item.revision ? stageNames[item.stage]+" · Version "+item.revision : "New draft"}</p>
              <h2>{item.collection} · {item.channel}</h2>
              <p>{item.planned_on && dayLabel(item.planned_on)}</p>
            </div>
          </header>
          {editing ? <fieldset disabled={saving}>
            <div className={s.fields}>
              <label>Collection<select value={item.collection} onChange={e => template(e.target.value as Line,item.channel)}>
                {lines.map(line => <option key={line}>{line}</option>)}</select>
              </label>
              <label>Channel<select value={item.channel} onChange={e => template(item.collection,e.target.value as Channel)}>
                {channels.map(channel => <option key={channel}>{channel}</option>)}</select>
              </label>
              <label>Plan date<input type="date" min="1000-01-01" max="9999-12-31" value={item.planned_on}
                onChange={e=>change({planned_on:e.target.value})} /></label>
            </div>
            <div className={s.locales}>
              {locales.map(language => <button key={language} type="button" aria-pressed={lang===language}
                onClick={()=>setLang(language)}>{language === "en" ? "English" : "Español"}</button>)}
            </div>
            <label>{email ? "Subject" : "Headline"}<input lang={lang} value={item[title]} maxLength={120}
              onChange={e=>change({[title]:e.target.value})} /></label>
            <label>{email ? "Email copy" : "Text"}<textarea lang={lang} value={item[body]} maxLength={3000} rows={7}
              onChange={e=>change({[body]:e.target.value})}/></label>
            <p><Link href={destination(item.collection,lang)} target="_blank" rel="noreferrer">Preview storefront link</Link> · Added to the handoff automatically.</p>
            <p>Show the lace resting on the shoulders. Keep devotional portraits and statues out of the frame. Omit names, contact details and private stories.</p>
            <div className={s.actions}>
              {(dirty || !item.revision) ? <button className={s.primary} onClick={()=>save("draft")}>Save draft</button> :
                <button className={s.primary} onClick={()=>save("review")}>Start review</button>}
              {item.revision > 0 && !dirty && <button onClick={()=>save("archived")}>Archive</button>}
            </div>
          </fieldset> : <>
            <div className={s.review}>
              {locales.map(language => <article key={language} lang={language}>
                <h3>{language === "en" ? "English" : "Español"}</h3>
                <h4>{language==="en" ? item.en_title : item.es_title}</h4>
                <p>{language==="en" ? item.en_body : item.es_body}</p>
                <Link href={destination(item.collection,language)} target="_blank" rel="noreferrer">
                  {language === "en" ? "Check storefront link" : "Revisar enlace de la tienda"}</Link>
                {approved && <button disabled={saving} className={s.copy} onClick={()=>copy(language)}>{language==="en" ? "Copy English" : "Copiar español"}</button>}
              </article>)}
            </div>
            {item.stage === "review" &&
              <label className={s.check}><input type="checkbox" checked={reviewed} disabled={saving} onChange={e=>setReviewed(e.target.checked)} />
              I checked both versions, links, permissions and availability. Any pendant previews are labeled as concepts.</label>}
            {approved && <p>Ready for manual handoff. {email && "Verify the audience’s current consent and add an unsubscribe link in your email provider."}</p>}
            <div className={s.actions}>
              {item.stage === "review" && <button className={s.primary} disabled={saving||!reviewed} onClick={()=>save("approved")}>Approve both versions</button>}
              {approved && <button className={s.primary} disabled={saving} onClick={download}>Download both (.txt)</button>}
              <button disabled={saving} onClick={()=>save("draft")}>Return to draft</button>
              {approved && <button disabled={saving} onClick={()=>save("archived")}>Archive</button>}
            </div>
          </>}
          <div role="status">{saving ? "Saving…" : status}</div>
          {error && <p role="alert">{error}</p>}
        </section>
      </div>
      <nav aria-label="Studio shortcuts" className={s.related}>
        <Link href="/admin/playbooks">Marketing playbooks</Link>
        <Link href="/admin/follow-ups?topic=marketing">Plan a follow-up</Link>
        <Link href="/admin/inbox">Inbox</Link>
      </nav>
    </div>
  );
}
