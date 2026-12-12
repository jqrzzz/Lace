"use client";

import Link from "next/link";
import KeyManager, { type KeyForm } from "./KeyManager";
import type { StudioKey, StudioScope } from "@/lib/studio/access-types";
import { useRef, useState } from "react";
import { Bot, Cable, Clipboard, Download, FileText, ShieldCheck } from "lucide-react";
import { adminFetchJSON } from "@/lib/admin-fetch";
import { REPORTS, studioInstructions, type ReportScope } from "@/lib/studio/catalog";
import { cn } from "@/lib/utils";

type View = "brief" | "action" | "mcp";
const modes = [
  ["brief", FileText, "Prepare a brief"],
  ["action", Bot, "ChatGPT Action"],
  ["mcp", Cable, "MCP & API"],
] as const;
const hints = {
  operations: "Shipping, inbox, stock alerts and gifts",
  restock: "SKU quantities and suggested purchases",
  finance: "Private estimates by SKU after gifts and fees",
  workflow: "Veil quantities and batch counts at each stage",
  sales: "Two weeks of sales and order totals",
};
const primary = "rounded-xl px-4 py-3 text-sm text-white bg-burgundy hover:bg-burgundy/90 disabled:opacity-50";
const secondary = "rounded-xl text-burgundy bg-paper border border-border inline-flex gap-2 items-center text-sm py-2.5 px-3 hover:border-burgundy disabled:opacity-50";

function download(name: string, text: string, type: string) {
  const href = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = href;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 2500);
}

function Copy({ value, label }: { value: string; label: string }) {
  const [notice, setNotice] = useState("");
  return (
    <div className="flex gap-2 items-center flex-wrap">
      <button className={secondary} onClick={async () => {
        try { await navigator.clipboard.writeText(value); setNotice("Copied"); }
        catch { setNotice("Clipboard blocked. Select the text and copy it manually."); }
      }}><Clipboard size={15}/>{label}</button>
      <span role="status" className="text-xs text-warm-gray">{notice}</span>
    </div>
  );
}

type PrepareKey = ((scopes: StudioScope[]) => void) | undefined;

export default function Connections({ demo, origin, keys }: { demo: boolean; origin: string | null; keys: StudioKey[] | null }) {
  const keyForm = useRef<KeyForm>(null);
  const prepare: PrepareKey = keys ? scopes => keyForm.current?.prepare(scopes) : undefined;
  const [view, setView] = useState<View>("brief");
  return (
    <>
    <p className="text-sm text-warm-gray">
      To check numbers privately before sharing, <Link href="/admin/chat?quick=review" className="text-burgundy underline">
        compare prices and review gift and production stages in Vela</Link>.
    </p>
    <div className="min-w-0 rounded-2xl border border-border bg-paper">
      <div role="group" aria-label="Connection method" className="flex flex-wrap p-2 gap-1 border-b border-border-light">
        {modes.map(([id, Icon, name]) => (
          <button key={id} aria-pressed={view === id} onClick={() => setView(id)}
            className="flex grow basis-40 justify-center items-center gap-2 py-3 rounded-xl text-sm font-medium text-warm-gray hover:bg-burgundy/5 aria-pressed:bg-burgundy/10 aria-pressed:text-burgundy">
            <Icon size={17}/>{name}
          </button>
        ))}
      </div>
      <Configure key={view} view={view} demo={demo} origin={origin} prepare={prepare}/>
    </div>
    {keys ? <KeyManager ref={keyForm} initial={keys} demo={demo}/> : (
      <p role="alert" id="access-keys" className="p-5 text-sm rounded-2xl bg-paper border border-border">
        Couldn’t verify access keys. Check the studio migrations and reload before creating a new key.
      </p>
    )}
    </>
  );
}

function Configure({ view, demo, origin, prepare }: { prepare: PrepareKey; view: View; demo: boolean; origin: string | null }) {
  const [selected, setSelected] = useState<ReportScope[]>(["operations"]);
  const [drafts, setDrafts] = useState(false);
  const [report, setReport] = useState<{ text: string; partial: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const query = [...selected, ...(drafts ? ["drafts"] : [])].join(",");
  const path = "/api/studio/openapi.json?scopes=" + query;
  const address = origin ?? "https://studio.example.invalid";
  const title = view === "brief" ? "Your studio brief" : view === "action" ? "Connect a private GPT" : "Connect a reporting tool";

  async function generate() {
    if (!selected.length || busy) return;
    setError(""); setBusy(true); setReport(null);
    try {
      const { data } = await adminFetchJSON<{ text: string; partial: boolean; demo: boolean }>(
        "/api/admin/brief-export?reports=" + selected.join(","), { cache: "no-store" });
      if (data.demo !== demo || !data.text) throw new Error();
      setReport(data);
    } catch {
      setError("Couldn’t prepare these reports. Check your access and refresh the page.");
    } finally { setBusy(false); }
  }
  async function schema() {
    if (!query || busy) return;
    setBusy(true); setError("");
    try {
      const res = await fetch(path, { cache: "no-store" });
      if (!res.ok) throw new Error();
      const json = await res.json();
      if (!json.openapi || !json.paths) throw new Error();
      // Keep sample downloads disconnected even if a site URL was configured.
      json.servers = [{ url: address }];
      download("lace-studio" + (origin ? "" : "-example") + ".json", JSON.stringify(json, null, 2), "application/json");
    } catch { setError("Couldn’t prepare the schema. Try again."); }
    finally { setBusy(false); }
  }
  return (
    <div className="p-4 sm:p-6 grid gap-6 xl:grid-cols-[minmax(16rem,.85fr)_minmax(0,1.45fr)]">
      <div>
        <h2 className="text-3xl tracking-tight">{title}</h2>
        <p className="mt-1 mb-4 text-sm leading-relaxed text-warm-gray">
          {view === "brief" ? "Review a snapshot, then copy it into a private chat. No connection needed." :
            view === "action" ? "Choose the actions to include in your schema. Match them to your key permissions." :
              "Select the reports you want to read. Your key determines what the client can access."}
        </p>
        <fieldset className="space-y-2" disabled={busy}>
          <legend className="sr-only">Reports to include</legend>
          {REPORTS.map(({ scope, title }) => (
            <label key={scope} className={cn("flex items-center gap-3 rounded-xl border p-3 cursor-pointer",
              selected.includes(scope) ? "border-rose-gold bg-burgundy/5" : "border-border")}>
              <input type="checkbox" className="size-4 shrink-0 accent-burgundy" checked={selected.includes(scope)}
                onChange={e => {
                  setSelected(e.target.checked ? [...selected, scope] : selected.filter(k => k !== scope));
                  setReport(null); setError("");
                }}/>
              <span className="text-sm font-medium">{title}<span className="block text-xs font-normal text-warm-gray mt-1">{hints[scope]}</span></span>
            </label>
          ))}
          {view === "action" && (
            <label className="flex items-center gap-3 text-sm p-3 rounded-xl border border-border">
              <input type="checkbox" className="size-4 shrink-0 accent-burgundy" checked={drafts} onChange={e => setDrafts(e.target.checked)}/>
              <span>Suggest follow-ups<span className="block mt-1 text-xs text-warm-gray">Creates a draft for review only</span></span>
            </label>
          )}
        </fieldset>
        {selected.includes("finance") && (
          <p className="text-xs mt-3 leading-relaxed text-burgundy">
            Contribution reveals sensitive cost information. Share only with a trusted service.
            {view !== "brief" && " Ask how a $75 retail price would affect the contribution on one veil."}
          </p>
        )}
        {selected.includes("workflow") && view !== "brief" && (
          <p className="text-xs mt-3 leading-relaxed text-warm-gray">
            Try asking how many gift veils are still owed and which batches need review.
          </p>
        )}
        {view === "brief" && <button className={cn(primary, "mt-4 w-full")} disabled={busy || !selected.length}
          onClick={generate}>{busy ? "Preparing…" : report ? "Refresh brief" : "Prepare brief"}</button>}
        {error && <p role="alert" className="mt-3 text-sm text-burgundy">{error}</p>}
      </div>
      <div className="min-w-0 space-y-4">
        {view === "brief" ? (
          report ? <>
            <div className="flex justify-between flex-wrap gap-2 items-center">
              <h3 className="text-2xl">Review before sharing</h3>
              <span className="text-xs text-warm-gray">{demo ? "Sample" : "Private"} · {report.partial ? "Some figures unavailable" : "Ready"}</span>
            </div>
            <textarea aria-label="Studio brief preview" readOnly rows={12} value={report.text}
              className="w-full p-4 rounded-xl border border-border bg-cream/50 text-sm leading-relaxed"/>
            <div className="flex items-center flex-wrap gap-2">
              <Copy key={report.text} value={report.text} label="Copy brief"/>
              <button className={secondary} onClick={() => download("lace-studio-brief.md", report.text, "text/markdown")}>
                <Download size={15}/> Download
              </button>
              <button className="p-2 text-sm text-burgundy" onClick={() => setReport(null)}>Clear</button>
            </div>
          </> : (
            <div className="rounded-xl bg-cream/65 border border-border-light p-5 sm:p-7 flex flex-col justify-center min-h-full">
              <ShieldCheck className="text-gold-dark mb-4" size={24}/>
              <h3 className="text-2xl mb-2">Only the figures you select</h3>
              <p className="text-sm leading-relaxed text-warm-gray">Your brief leaves out names, addresses, order numbers, messages, supplier costs and contributor stories. You decide whether to share it.</p>
              <p className="mt-5 pt-4 border-t border-border text-sm text-burgundy">Try asking “What should I focus on today, and which numbers support that?”</p>
            </div>
          )
        ) : (
          <IntegrationGuide {...{ query, origin, address, path, schema, selected, busy, drafts, prepare }} action={view === "action"}/>
        )}
      </div>
    </div>
  );
}

function IntegrationGuide({ query, origin, address, path, schema, selected, busy, drafts, prepare, action }: {
  prepare: PrepareKey;
  query: string; origin: string | null; address: string; path: string; schema: () => void;
  selected: ReportScope[]; busy: boolean; drafts: boolean; action: boolean;
}) {
  const url = address + (action ? path : "/api/studio/mcp");
  return (
    <div className="space-y-4 text-sm leading-relaxed">
      {!origin && <p className="rounded-xl bg-burgundy/5 text-burgundy px-4 py-3">
        Example only. Live setup needs a connected database and a verified HTTPS site URL in NEXT_PUBLIC_SITE_URL.
      </p>}
      <ol className="space-y-2 list-decimal pl-5 marker:text-burgundy">
        <li>Make a separate <a href="#access-keys" className="underline text-burgundy">studio key</a> with matching permissions. Keep it out of chat and code.</li>
        {action ? <>
          <li>In a private GPT, create an Action. Choose API Key and Bearer authentication. Paste the studio key in the authentication field.</li>
          <li>Import the schema below. Copy the instructions to the GPT and test with a harmless request. Keep the GPT private because its users share access.</li>
        </> : <>
          <li>Choose a client that supports Streamable HTTP with a bearer token. Use the MCP endpoint below and supply the key through the client’s secret settings.</li>
          <li>List tools to verify access. MCP is read-only. Clients requiring OAuth need a different setup.</li>
        </>}
      </ol>
      {query ? <>
        <div className="bg-cream/60 border border-border rounded-xl p-3">
          <p className="text-xs mb-1 text-warm-gray">{action ? "OpenAPI 3.1 schema" : "MCP endpoint"}</p>
          <code className="break-all text-xs">{url}</code>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {prepare && <a href="#access-keys" className={primary}
            onClick={() => prepare(drafts ? [...selected, "drafts"] : selected)}>Set up a matching key</a>}
          {origin && <Copy key={url} value={url} label={action ? "Copy schema URL" : "Copy MCP URL"}/>}
          <button disabled={busy} className={secondary} onClick={schema}><Download size={15}/>{origin ? "Download schema" : "Download example schema"}</button>
        </div>
        {action ? <>
          <details className="rounded-xl border border-border p-3">
            <summary className="cursor-pointer font-medium">Suggested GPT instructions</summary>
            <p className="my-3 text-xs whitespace-pre-wrap">{studioInstructions}</p>
            <Copy value={studioInstructions} label="Copy instructions" />
          </details>
          {drafts && <p>Proposals appear in <Link href="/admin/follow-ups" className="underline text-burgundy">Follow-ups</Link>. Approving a task adds it to your to-do list.</p>}
        </> : <div>
          <h3 className="text-2xl mb-2">REST endpoints</h3>
          {selected.map(scope => <p key={scope} className="mb-1"><code className="text-xs">GET /api/studio/v1/{scope}</code></p>)}
          <p className="mt-2 text-xs text-warm-gray">Use an Authorization header with a Bearer key. Each key allows 60 requests per minute.</p>
        </div>}
      </> : <p>Choose at least one permission.</p>}
    </div>
  );
}
