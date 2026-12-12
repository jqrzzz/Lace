"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { adminFetchJSON } from "@/lib/admin-fetch";
import { ApiClientError } from "@/lib/client";
import type { OrderShippingAddress } from "@/lib/lace/types";
import { useAdminActor } from "../../AdminContext";

const fields = [
  ["name", "Recipient name", 100], ["line1", "Street address", 120],
  ["line2", "Apartment or suite (optional)", 120], ["city", "City", 80],
  ["state", "US state", 2], ["zip", "ZIP code", 10],
] as const;

export default function AddressCorrection({ orderNumber, address }: {
  orderNumber: string;
  address: OrderShippingAddress | null;
}) {
  const { actor } = useAdminActor();
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  // Preserve the snapshot from when editing started, even across a router refresh.
  const [previous, setPrevious] = useState<OrderShippingAddress | null | undefined>(undefined);
  const [confirmed, setConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  if (actor?.role !== "owner" || actor.id === "demo" ||
      (address?.country?.trim() && address.country.trim().toUpperCase() !== "US")) return null;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !confirmed || previous === undefined) return;
    const form = new FormData(event.currentTarget);
    const address = { ...Object.fromEntries(form), country: "US" };
    setPending(true);
    setError("");
    try {
      const { data } = await adminFetchJSON<{ saved: boolean }>(
        `/api/admin/orders/${encodeURIComponent(orderNumber)}/address`, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ previous, address, reviewed: confirmed }),
        },
      );
      if (data.saved !== true) throw new Error();
      setPrevious(undefined);
      setSaved(true);
      startTransition(() => router.refresh());
    } catch (err) {
      setError(err instanceof ApiClientError && err.status ? err.message : "Couldn’t confirm the update. Refresh before retrying.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-4 border-t border-border pt-3 text-sm text-ink print:hidden">
      {saved && <p role="status" className="mb-2 text-emerald-800">Shipping address updated.</p>}
      {previous === undefined ? (
        <button type="button" disabled={refreshing} className="text-burgundy underline underline-offset-4"
          onClick={() => { setPrevious(address); setConfirmed(false); setSaved(false); setError(""); }}>
          Correct shipping address
        </button>
      ) : (
        <form onSubmit={save} autoComplete="off">
          <p className="mb-3 text-xs leading-relaxed text-warm-gray">
            Verify this US address with the customer. This changes only the order’s shipping address. No email is sent.
          </p>
          <fieldset disabled={pending} className="grid grid-cols-2 gap-3">
            {fields.map(([key, label, limit]) => (
              <label key={key} className={key === "state" || key === "zip" ? "min-w-0" : "col-span-2"}>
                {label}
                <input name={key} defaultValue={previous?.[key] ?? ""} required={key !== "line2"}
                  maxLength={limit} pattern={key === "state" ? "[a-zA-Z]{2}" : key === "zip" ? "[0-9]{5}(-[0-9]{4})?" : undefined}
                  onChange={() => { setConfirmed(false); setError(""); }}
                  className="mt-1 block h-11 w-full rounded-lg border border-border bg-ivory px-3 text-base" />
              </label>
            ))}
            <label className="col-span-2 flex items-start gap-2">
              <input className="mt-1 size-4 shrink-0 accent-burgundy" type="checkbox"
                checked={confirmed} onChange={e => setConfirmed(e.target.checked)} required />
              I verified the recipient and address for {orderNumber}.
            </label>
            {error && <p role="alert" className="col-span-2 text-red-800">{error}</p>}
            <button disabled={!confirmed} className="min-h-11 rounded-lg bg-burgundy px-2 text-white disabled:opacity-50">
              {pending ? "Saving…" : "Save address"}
            </button>
            <button type="button" onClick={() => setPrevious(undefined)}>Cancel</button>
          </fieldset>
        </form>
      )}
    </div>
  );
}
