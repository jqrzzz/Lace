"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, X } from "lucide-react";
import { adminFetchJSON } from "@/lib/admin-fetch";
import { ApiClientError } from "@/lib/client";
import { formatAddress } from "@/lib/lace/order-fulfillment";
import { CARRIERS, readyToShip, type Shipment } from "@/lib/lace/shipping-batch";

const field = "mt-1.5 block h-11 w-full rounded-lg border border-border bg-ivory px-3 text-base text-ink";

export default function ShipmentDialog({ order, demo, onClose, onSaved }: {
  order: Shipment;
  demo: boolean;
  onClose: () => void;
  onSaved: (order: Shipment, sent: boolean) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [tracking, setTracking] = useState(order.tracking ?? "");
  const [carrier, setCarrier] = useState(order.carrier?.toLowerCase() ?? "");
  const [confirmed, setConfirmed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const canShip = readyToShip(order);
  const validTracking = Boolean(tracking.trim() && Object.hasOwn(CARRIERS, carrier));
  const withoutTracking = !tracking.trim() && !order.tracking && !carrier;
  const changed = tracking.trim() !== (order.tracking ?? "") || carrier !== (order.carrier?.toLowerCase() ?? "");

  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);

  async function update(ship: boolean) {
    if (demo || pending || order.held || !order.number || (!canShip && order.status !== "shipped")) return;
    if (ship ? !canShip || !confirmed || !(validTracking || withoutTracking) : !validTracking || !changed) return;
    setPending(true);
    setError("");
    try {
      const path = ship ? "mark-shipped" : "add-tracking";
      await adminFetchJSON(`/api/admin/orders/${encodeURIComponent(order.number)}/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tracking_number: tracking.trim() || undefined,
          carrier: carrier || undefined,
        }),
      });
      onSaved(order, ship);
    } catch (e) {
      setError(e instanceof ApiClientError && e.status
        ? e.message
        : "We couldn’t confirm the update. Refresh the order before trying again.");
      setPending(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="shipment-heading"
      onCancel={e => pending ? e.preventDefault() : onClose()}
      onClick={e => { if (e.target === e.currentTarget && !pending) onClose(); }}
      className="m-auto w-[min(560px,94vw)] max-h-[92dvh] rounded-2xl bg-paper text-sm text-ink shadow-xl backdrop:bg-black/50"
    >
      <div className="space-y-4 p-5 sm:p-7 wrap-anywhere">
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 id="shipment-heading" className="text-3xl">{order.number}</h2>
            <p className="mt-1 text-xs text-warm-gray">
              {demo ? "Sample · Do not ship" : canShip ? "Verify the recipient and items before dispatch." : "Update tracking for this shipment."}
            </p>
          </div>
          <button type="button" aria-label="Close package" disabled={pending} className="-mt-2 -mr-2 p-3" onClick={onClose}>
            <X size={20} />
          </button>
        </header>
        <div className="rounded-xl bg-cream p-4 leading-relaxed">
          <p className="whitespace-pre-line">{formatAddress(order.address) || "No shipping address saved."}</p>
          <ul className="mt-3 space-y-1 border-t border-border pt-3">
            {order.items.map((item, i) => (
              <li key={i}>
                {item.quantity} × {item.name}{item.variant_name && ` · ${item.variant_name}`}
                <span className="block text-xs text-warm-gray">{item.sku}</span>
              </li>
            ))}
          </ul>
          {order.gift && (
            <div className="mt-3 border-t border-border pt-3">
              <p className="font-medium text-burgundy">{order.note ? "Handwrite this gift note" : "Gift order"}</p>
              {order.note && <p className="mt-1 whitespace-pre-line">{order.note}</p>}
            </div>
          )}
        </div>
        {demo ? (
          <p className="leading-relaxed text-warm-gray">Tracking and shipment updates are disabled for sample orders.</p>
        ) : (
          <>
            <fieldset disabled={pending} className="grid gap-3 sm:grid-cols-[1fr_2fr]">
              <label>
                Carrier
                <select value={carrier} onChange={e => setCarrier(e.target.value)} className={field}>
                  <option value="">Choose</option>
                  {Object.entries(CARRIERS).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
                </select>
              </label>
              <label className="min-w-0">
                Tracking number
                <input autoComplete="off" value={tracking} onChange={e => setTracking(e.target.value)} maxLength={120} className={field} />
              </label>
            </fieldset>
            <p className="text-xs leading-relaxed text-warm-gray">
              {canShip && !order.tracking && "Leave both fields empty to ship without tracking. "}
              Saving records the change in the store only. It sends no email and buys no postage.
            </p>
            {canShip && (
              <label className="flex items-start gap-3 border-t border-border pt-4">
                <input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-burgundy" checked={confirmed}
                  disabled={pending} onChange={e => setConfirmed(e.target.checked)} />
                I verified the contents and handed {order.number} to the carrier.
              </label>
            )}
            {error && <p role="alert" className="text-red-700">{error}</p>}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={pending || !validTracking || !changed}
                onClick={() => update(false)}
                className="min-h-11 grow rounded-xl border border-border px-4 font-medium text-burgundy disabled:opacity-50"
              >
                Save tracking{canShip && " only"}
              </button>
              {canShip && (
                <button
                  type="button"
                  disabled={pending || !confirmed || !(validTracking || withoutTracking)}
                  onClick={() => update(true)}
                  className="min-h-11 grow rounded-xl bg-burgundy px-4 font-medium text-white disabled:opacity-50"
                >
                  Mark shipped
                </button>
              )}
              {pending && <Loader2 aria-label="Saving" size={15} className="animate-spin" />}
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
