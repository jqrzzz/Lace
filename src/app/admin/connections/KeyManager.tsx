"use client";

import { useImperativeHandle, type Ref, useEffect, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Copy, KeyRound, Plus } from "lucide-react";
import { adminFetchJSON } from "@/lib/admin-fetch";
import { ApiClientError } from "@/lib/client";
import { studioScopes, validKeyName, type StudioKey, type StudioScope } from "@/lib/studio/access-types";

const permissions: Record<StudioScope, [string, string]> = {
  operations: ["Operations", "Read packing, inbox, approval, stock and giving counts."],
  restock: ["Restock", "Read quantities and restock suggestions."],
  sales: ["Sales", "Read sales totals and trends."],
  finance: ["Private contribution", "Read SKU estimates and simulate prices. Can reveal cost information."],
  workflow: ["Giving and production", "Read counts by stage, without private notes or recipients."],
  drafts: ["Follow-up drafts", "Submit suggestions for owner review."],
};
const primary = "inline-flex items-center justify-center gap-2 text-sm rounded-xl py-2.5 px-4 bg-burgundy hover:bg-burgundy/90 text-white disabled:opacity-50";
const secondary = "text-sm rounded-xl px-3 py-2.5 text-burgundy border border-border hover:bg-burgundy/5 disabled:opacity-50";
const field = "block mt-1 rounded-xl px-3 py-2.5 w-full min-w-0 text-base border border-border bg-paper text-ink";
const endpoint = "/api/admin/connections";
const utc = (date: string) => new Date(date).toISOString().slice(0, 16).replace("T", " ");

export type KeyForm = { prepare: (scopes: StudioScope[]) => void };

export default function KeyManager({ demo, initial, ref }: {
  demo: boolean; initial: StudioKey[]; ref: Ref<KeyForm>;
}) {
  const router = useRouter();
  const [samples, setSamples] = useState<StudioKey[]>([]);
  const [secret, setSecret] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [preset, setPreset] = useState<StudioScope[]>(["operations"]);
  const [busy, setBusy] = useState(false);
  const [refreshing, startTransition] = useTransition();
  const [now, setNow] = useState(0);
  const disabled = busy || refreshing;
  const keys = demo ? samples : initial;

  // Never replace a pending form or hide an uncollected secret. Permissions
  // are preselected only by the explicit setup shortcut, never by a URL.
  useImperativeHandle(ref, () => ({
    prepare(scopes) {
      if (disabled || secret || confirm || creating) {
        setNotice("Finish the current key step first, then check your permissions.");
        return;
      }
      reset();
      setPreset(scopes);
      setCreating(true);
    },
  }));

  // Clear any single-display value when the page leaves view or is cached.
  useEffect(() => {
    const hide = () => setSecret("");
    const tick = window.setInterval(() => setNow(Date.now()), 30000);
    const first = window.setTimeout(() => setNow(Date.now()), 0);
    window.addEventListener("pagehide", hide);
    return () => {
      window.removeEventListener("pagehide", hide);
      window.clearInterval(tick);
      window.clearTimeout(first);
    };
  }, []);
  useEffect(() => {
    if (!secret) return;
    const timer = window.setTimeout(() => {
      setSecret("");
      setNotice("The key is now hidden. If you missed it, revoke it and create a new one.");
    }, 120000);
    return () => window.clearTimeout(timer);
  }, [secret]);

  function reset() {
    setError(""); setNotice(""); setConfirm(null); setCreating(false); setSecret("");
  }
  function problem(e: unknown) {
    setError(e instanceof ApiClientError && e.status ? e.message : "Couldn’t verify the change. Refresh before trying again.");
  }
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (disabled) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name")).trim();
    const days = Number(form.get("days"));
    const scopes = studioScopes.filter(s => form.has(s));
    if (!validKeyName(name)) return setError("Give the connection a short name. Keep passwords and keys out of the name.");
    if (!scopes.length) return setError("Choose at least one permission.");
    setBusy(true); setError("");
    try {
      if (demo) {
        const time = Date.now();
        setSamples(rows => [{
          id: "sample-" + time, prefix: "Sample " + (rows.length + 1), name, scopes,
          created_at: new Date(time).toISOString(), expires_at: new Date(time + days * 86400000).toISOString(),
          last_used_at: null, revoked_at: null,
        }, ...rows]);
        setNotice("Sample created. A live store shows the secret once after creation.");
      } else {
        const { data } = await adminFetchJSON<{ key: StudioKey; secret: string }>(endpoint, {
          method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, days, scopes }),
        });
        setSecret(data.secret);
        startTransition(() => router.refresh());
      }
      setCreating(false);
    } catch (e) { problem(e); }
    finally { setBusy(false); }
  }
  async function revoke(id: string) {
    if (confirm !== id || disabled) return;
    setBusy(true); setError("");
    try {
      if (demo) {
        setSamples(rows => rows.map(k => k.id === id ? { ...k, revoked_at: new Date().toISOString() } : k));
      } else {
        await adminFetchJSON(endpoint, {
          method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }),
        });
        startTransition(() => router.refresh());
      }
      setNotice(demo ? "Sample key revoked." : "Key revoked. New requests with this key will be denied.");
      setConfirm(null);
    } catch (e) { problem(e); }
    finally { setBusy(false); }
  }

  return (
    <section id="access-keys" aria-labelledby="keys-title" className="scroll-mt-20 rounded-2xl bg-paper border border-border text-ink p-4 sm:p-6 space-y-4 wrap-anywhere">
      <header className="flex items-center gap-3 justify-between flex-wrap">
        <h2 id="keys-title" className="text-3xl tracking-tight flex items-center gap-2">
          <KeyRound className="text-burgundy" size={19}/>Access keys
        </h2>
        {!creating && !secret && !confirm && (
          <button className={primary} type="button" disabled={disabled} onClick={() => { reset(); setPreset(["operations"]); setCreating(true); }}>
            <Plus size={16}/>{demo ? "New sample key" : "New key"}
          </button>
        )}
      </header>
      <p className="text-sm text-warm-gray">
        {demo ? "Practice only. Sample keys grant no access and disappear when you leave this page."
          : "Use one key per connection. Grant only the permissions it needs. Each key allows 60 requests per minute."}
      </p>
      {creating && (
        <form onSubmit={create} className="rounded-xl bg-burgundy/5 p-4">
          <fieldset disabled={disabled} className="space-y-4 min-w-0">
            <div className="grid sm:grid-cols-[1fr_auto] gap-3 text-sm">
              <label className="min-w-0">Connection name
                <input name="name" className={field} placeholder="e.g. My private GPT" required maxLength={64} autoComplete="off"/>
              </label>
              <label>Expires in
                <select className={field} name="days" defaultValue="30">
                  {[1, 7, 30, 90].map(n => <option key={n} value={n}>{n} {n === 1 ? "day" : "days"}</option>)}
                </select>
              </label>
            </div>
            <fieldset className="grid sm:grid-cols-2 gap-2 min-w-0">
              <legend className="text-sm mb-2">Permissions</legend>
              {studioScopes.map(scope => (
                <label key={scope} className="flex gap-2.5 rounded-xl bg-paper border border-border p-3 cursor-pointer">
                  <input type="checkbox" name={scope} defaultChecked={preset.includes(scope)} className="accent-burgundy size-4 shrink-0 mt-0.5"/>
                  <span className="text-sm">{permissions[scope][0]}<small className="block text-xs mt-1 text-warm-gray">{permissions[scope][1]}</small></span>
                </label>
              ))}
            </fieldset>
            <div className="flex flex-wrap gap-2">
              <button className={primary} type="submit">{demo ? "Create sample" : "Create key"}</button>
              <button className={secondary} type="button" onClick={reset}>Cancel</button>
            </div>
          </fieldset>
        </form>
      )}
      {secret && (
        <div className="print:hidden rounded-xl bg-burgundy/5 p-4 space-y-3">
          <p role="status" className="text-sm">
            <strong>Copy this secret now.</strong> It disappears in two minutes. Use the private authentication field in your integration. Never paste it into a chat, instructions or shared file.
          </p>
          <code className="block select-all break-all rounded-lg bg-paper border border-border p-3 text-xs">{secret}</code>
          <div className="flex gap-2 flex-wrap">
            <button className={primary} type="button" onClick={async () => {
              try {
                await navigator.clipboard.writeText(secret);
                reset(); setNotice("Key copied and hidden.");
              } catch { setError("Clipboard unavailable. Select the key and copy it manually."); }
            }}><Copy size={15}/> Copy and hide</button>
            <button className={secondary} type="button" onClick={reset}>Hide key</button>
          </div>
        </div>
      )}
      {error && <p className="text-sm text-burgundy" role="alert">{error}</p>}
      {notice && <p className="text-sm" role="status">{notice}</p>}
      {!!keys.length && (
        <ul className="divide-y divide-border-light text-sm">
          {keys.map(k => {
            const expired = Date.parse(k.expires_at) <= now;
            const state = k.revoked_at ? "Revoked" : expired ? "Expired" : demo ? "Sample" : now ? "Active" : "";
            return (
              <li key={k.id} className="py-3 flex gap-3 justify-between items-center flex-wrap">
                <div className="min-w-0">
                  <p className="font-medium">{k.name} <span className="ml-1 text-burgundy text-xs">{state}</span></p>
                  <p className="mt-1 text-xs text-warm-gray"><code>{k.prefix}</code> · {k.scopes.map(s => permissions[s][0]).join(", ")}</p>
                  <p className="mt-1 text-xs text-warm-gray">
                    {k.revoked_at ? "Revoked " + utc(k.revoked_at) : (expired ? "Expired " : "Expires ") + utc(k.expires_at)} UTC
                    {" · "}{k.last_used_at ? "Last used " + utc(k.last_used_at) + " UTC" : "Never used"}
                  </p>
                </div>
                {!k.revoked_at && !expired && !creating && !secret && (confirm === k.id ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs w-full">Disconnect {k.name} immediately?</p>
                    <button disabled={disabled} type="button" className={primary} onClick={() => void revoke(k.id)}>Confirm revoke</button>
                    <button disabled={disabled} type="button" className={secondary} onClick={reset}>Cancel</button>
                  </div>
                ) : <button disabled={disabled || !!confirm} type="button" aria-label={"Revoke " + k.name}
                  className={secondary} onClick={() => { reset(); setConfirm(k.id); }}>Revoke</button>)}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
