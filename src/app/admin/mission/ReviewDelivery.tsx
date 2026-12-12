"use client";

import { useState, type FormEvent } from "react";
import { adminFetchJSON } from "@/lib/admin-fetch";
import { ApiClientError } from "@/lib/client";
import { decisionSchema, demoReview, type Review } from "@/lib/lace/mission-review";

const control = "block mt-1 w-full min-w-0 border border-border rounded-lg px-3 py-2 bg-paper text-ink text-base";
const action = "px-4 py-3 rounded-lg bg-[#682839] hover:bg-[#4d1927] text-white text-sm font-medium disabled:opacity-60";
const secondary = "py-2 text-sm underline underline-offset-4 text-burgundy";

type Props = {
  id: string; initial: Review | null; demo: boolean; quantity: number;
  city: string; country: string; example?: { latitude: number; longitude: number };
};

function date(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export default function ReviewDelivery({ id, demo, initial, quantity, city, country, example }: Props) {
  const [review, setReview] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<"revoke" | "withdraw" | null>(null);
  const verified = !!review?.verified_at;
  const published = !!review?.published_at;

  async function save(input: Record<string, unknown>) {
    if (busy) return;
    const parsed = decisionSchema.safeParse({ ...input, revision: review?.revision ?? 0 });
    setMessage("");
    if (!parsed.success || parsed.data.decision === "dispatch") {
      setError("Check the required fields. Use a reference code only and leave out links, contacts and personal details.");
      return;
    }
    const payload = parsed.data;
    if (payload.decision === "publish" && review?.proof_reference &&
      [payload.city, payload.country, payload.story].join(" ").toLowerCase().includes(review.proof_reference.toLowerCase())) {
      setError("The evidence reference must stay private.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const result = demo ? demoReview(id, review, payload) : (await adminFetchJSON<Review>(
        "/api/admin/mission/gifts/" + id + "/review",
        { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) },
      )).data;
      setReview(result);
      setConfirm(null);
      const response = {
        verify: "Evidence checked. This gift is private.",
        publish: "The public report can now show this entry.",
        withdraw: "Removed from the public report. The evidence remains private.",
        revoke: "Verification and any publication removed. Delivery remains recorded.",
      };
      setMessage(demo ? "Practice change only. The public report is unchanged." : response[payload.decision]);
    } catch (cause) {
      setError(cause instanceof ApiClientError ? cause.message : "Could not confirm this change. Reload the page.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (key: string) => String(data.get(key) ?? "").trim();
    void save(verified
      ? { decision: "publish", city: value("city"), country: value("country"),
        latitude: Number(value("latitude")), longitude: Number(value("longitude")),
        story: value("story") || null, consent: data.has("consent"), checked: data.has("checked") }
      : { decision: "verify", reference: value("reference"), confirmed: data.has("confirmed") });
  }

  return (
    <details className="mt-4 text-sm border-t border-border pt-3 text-ink wrap-anywhere">
      <summary className="cursor-pointer text-burgundy font-medium py-1">
        {published ? "Published · Review release" : verified ? "Verified privately · Review for publication" : "Verify delivery"}
      </summary>
      <div className="bg-cream p-4 rounded-xl mt-3 space-y-3 max-w-2xl">
        {demo && <p className="text-warm-gray">Practice with sample data. Changes disappear on reload. Use fictional details.</p>}
        {review?.verified_at && (
          <p>Evidence checked {date(review.verified_at)} · Private reference <strong>{review.proof_reference}</strong></p>
        )}
        {review?.published_at ? (
          <>
            <p className="font-medium">Published {date(review.published_at)} · {review.city}, {review.country} · {quantity} {quantity === 1 ? "veil" : "veils"}</p>
            <p>{review.latitude}, {review.longitude}</p>
            {review.public_story && <blockquote className="border-l-2 pl-3 border-burgundy">{review.public_story}</blockquote>}
          </>
        ) : !confirm && (
          <form key={verified ? "release" : "verify"} onSubmit={submit}>
            <fieldset disabled={busy} className="space-y-3 min-w-0">
              {!verified ? (
                <>
                  <legend className="font-medium mb-2">Step 1 · Verify privately</legend>
                  <p>Check the receipt or written confirmation in your private records. Record its code here. No names, addresses or links.</p>
                  <label className="block">Evidence reference
                    <input name="reference" className={control} required minLength={3} maxLength={64}
                      pattern="[A-Za-z][A-Za-z0-9._\x2f\x2d]{2,63}" title="Start with a letter and use 3–64 letters, digits, dots, underscores, slashes or dashes."
                      autoComplete="off" placeholder="REC-2026-014" />
                  </label>
                  <label className="flex items-start gap-2"><input type="checkbox" className="mt-1" required name="confirmed" />
                    I checked the destination, date and quantity against this evidence.</label>
                  <button className={action}>{demo ? "Practice verification" : "Save private verification"}</button>
                </>
              ) : (
                <>
                  <legend className="font-medium mb-2">Step 2 · Optional public release</legend>
                  <p>Use a city center, never a building or home. The map and annual report show the delivery day, veil count, place and any approved story.</p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <label>Public city<input className={control} required maxLength={80} name="city" defaultValue={city} /></label>
                    <label>Public country<input className={control} required maxLength={80} name="country" defaultValue={country} /></label>
                    <label>Latitude<input className={control} type="number" step="0.01" min="-90" max="90" name="latitude" required defaultValue={example?.latitude} placeholder="20.67" /></label>
                    <label>Longitude<input className={control} type="number" step="0.01" min="-180" max="180" name="longitude" required defaultValue={example?.longitude} placeholder="-103.35" /></label>
                  </div>
                  <label className="block">Public story (optional, up to 400 characters)
                    <textarea className={control} name="story" rows={3} maxLength={400} placeholder="Write a new, approved summary without identifying anyone." />
                  </label>
                  <label className="flex items-start gap-2"><input type="checkbox" className="mt-1" name="consent" required />
                    I have permission to share this location, quantity, delivery date and any story above.</label>
                  <label className="flex items-start gap-2"><input type="checkbox" className="mt-1" name="checked" required />
                    I checked for personal information, private notes and exact addresses.</label>
                  <button className={action}>{demo ? "Preview publication" : "Publish to the impact report"}</button>
                </>
              )}
            </fieldset>
          </form>
        )}
        {confirm ? (
          <div>
            <p>{confirm === "withdraw" ? "Withdraw the location and story? Private evidence will be kept."
              : "Remove verification, the private reference and any public entry? This keeps the arrival in the ledger."}</p>
            <div className="flex flex-wrap gap-4 mt-3">
              <button className={action} disabled={busy} onClick={() => void save({ decision: confirm })}>Confirm removal</button>
              <button className={secondary} disabled={busy} onClick={() => setConfirm(null)}>Cancel</button>
            </div>
          </div>
        ) : verified && (
          <div className="flex flex-wrap gap-x-5">
            {published && <button className={secondary} disabled={busy} onClick={() => setConfirm("withdraw")}>Withdraw publication</button>}
            <button className={secondary} disabled={busy} onClick={() => setConfirm("revoke")}>Remove verification</button>
          </div>
        )}
        <p role="status" className="text-warm-gray">{busy ? "Saving…" : message}</p>
        {error && <p role="alert" className="text-burgundy">{error}</p>}
      </div>
    </details>
  );
}
