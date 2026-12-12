"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ArrowUpRight, CircleAlert, Gift, Printer, Truck } from "lucide-react";
import StatusBadge from "@/components/ui/StatusBadge";
import { trackingUrl } from "@/lib/lace/order-fulfillment";
import { packingIssues, readyToShip, type Shipment } from "@/lib/lace/shipping-batch";
import { useAdminActor } from "../AdminContext";
import ShipmentDialog from "./ShipmentDialog";
import PrintBatch, { type DocumentKind } from "./PrintBatch";

export default function ShippingDesk({ orders, shipped, demo }: {
  orders: Shipment[];
  shipped: boolean;
  demo: boolean;
}) {
  const router = useRouter();
  const { refreshCounts } = useAdminActor();
  const [refreshing, startTransition] = useTransition();
  const [chosen, setChosen] = useState<string[]>([]);
  const [kind, setKind] = useState<DocumentKind>("pick");
  const [editing, setEditing] = useState<Shipment | null>(null);
  const [notice, setNotice] = useState("");
  const ready = orders.filter(readyToShip);
  const review = shipped ? [] : orders.filter(order => !readyToShip(order));
  const selected = ready.filter(order => chosen.includes(order.id));
  const all = ready.length > 0 && selected.length === ready.length;

  function onSaved(order: Shipment, sent: boolean) {
    if (sent) setChosen(ids => ids.filter(id => id !== order.id));
    setNotice(sent ? `${order.number} marked shipped.` : `Tracking saved for ${order.number}.`);
    setEditing(null);
    startTransition(() => router.refresh());
    void refreshCounts();
  }

  function orderRows(rows: Shipment[], blocked = false) {
    return (
      <ul className="divide-y divide-border-light">
        {rows.map(order => {
          const tracking = demo ? null : trackingUrl(order.carrier, order.tracking);
          const checked = selected.includes(order);
          return (
            <li key={order.id} className={`grid gap-3 px-4 py-5 sm:px-6 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_auto] xl:items-center ${checked ? "bg-blush/20" : ""}`}>
              <div className="flex items-start gap-3">
                {!shipped && !blocked && (
                  <input
                    type="checkbox"
                    aria-label={`Select ${order.number}`}
                    className="mt-1 size-4 shrink-0 cursor-pointer accent-burgundy"
                    checked={checked}
                    onChange={() => setChosen(ids => checked ? ids.filter(id => id !== order.id) : [...ids, order.id])}
                  />
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    {order.number ? (
                      <Link href={`/admin/orders/${encodeURIComponent(order.number)}`} className="font-medium text-burgundy hover:underline">
                        {order.number}
                      </Link>
                    ) : "Unnumbered order"}
                    <StatusBadge kind="order" status={order.status} />
                  </div>
                  <p className="mt-1 text-xs text-warm-gray">
                    {shipped ? "Shipped" : "Placed"} {(shipped ? order.shipped : order.placed)?.slice(0, 10) || "date unknown"}
                  </p>
                </div>
              </div>
              <div>
                <p className="font-medium">{order.address?.name || "Unknown recipient"}</p>
                <p className="mt-1 text-xs text-warm-gray">
                  {[order.address?.city, order.address?.state, order.address?.country].filter(Boolean).join(", ")}
                </p>
                {order.gift && (
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-burgundy">
                    <Gift size={14} /> {order.note ? "Gift · Handwrite note" : "Gift order"}
                  </p>
                )}
              </div>
              <div className="space-y-1">
                {!shipped && order.items.map((item, i) => (
                  <p key={i}>{item.quantity} × {item.name} <span className="text-warm-gray">{item.variant_name}</span></p>
                ))}
                {blocked && <p className="text-amber-800">{packingIssues(order).join(" · ")}</p>}
                {shipped && order.held && <p className="text-amber-800">Inventory hold</p>}
                {order.tracking ? (
                  <p className="text-xs text-warm-gray">
                    {order.carrier?.toUpperCase()}{" "}
                    {tracking ? (
                      <a href={tracking} target="_blank" rel="noreferrer" className="text-burgundy underline underline-offset-2">
                        {order.tracking} <ArrowUpRight size={13} className="inline" />
                      </a>
                    ) : order.tracking}
                  </p>
                ) : shipped && <p className="text-amber-800">No tracking saved</p>}
              </div>
              {blocked || order.held ? (
                order.held && <Link href="/admin/inventory" className="text-burgundy underline">Review stock</Link>
              ) : (
                <button
                  type="button"
                  onClick={() => { setNotice(""); setEditing(order); }}
                  disabled={refreshing || !order.number}
                  aria-haspopup="dialog"
                  className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-ivory px-4 text-sm font-medium text-burgundy hover:border-burgundy disabled:opacity-60"
                >
                  <Truck size={16} />
                  {demo ? "View package" : shipped ? "Tracking" : "Ship or track"}
                  <span className="sr-only"> {order.number}</span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <>
      {notice && <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      {review.length > 0 && (
        <section className="overflow-hidden rounded-2xl border border-amber-200 bg-paper text-sm">
          <h2 className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-5 py-3 text-xl text-amber-900">
            <CircleAlert size={17} /> Needs review ({review.length})
          </h2>
          {orderRows(review, true)}
        </section>
      )}
      <section className="overflow-hidden rounded-2xl border border-border bg-paper text-sm">
        <div className="border-b border-border p-4 sm:px-6">
          <h2 className="text-2xl">{shipped ? "Shipment history" : `Ready to ship (${ready.length})`}</h2>
          {!shipped && ready.length > 0 && (
            <>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <label className="flex min-h-11 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox" className="size-4 accent-burgundy" checked={all}
                    ref={node => { if (node) node.indeterminate = selected.length > 0 && !all; }}
                    onChange={() => setChosen(all ? [] : ready.map(order => order.id))}
                  />
                  Select all on page
                </label>
                <span role="status" className="mr-auto text-xs text-warm-gray">{selected.length} selected</span>
                <select
                  aria-label="Print document"
                  value={kind}
                  onChange={e => setKind(e.target.value as DocumentKind)}
                  className="h-11 min-w-0 rounded-xl border border-border bg-ivory px-3 max-sm:grow"
                >
                  <option value="pick">Pick list by SKU</option>
                  <option value="slips">Packing slips</option>
                  <option value="addresses">Address sheets</option>
                </select>
                <button
                  type="button"
                  onClick={() => window.print()}
                  disabled={!selected.length || refreshing}
                  className="flex h-11 items-center justify-center gap-2 rounded-xl bg-burgundy px-5 font-medium text-white disabled:opacity-50 max-sm:grow"
                >
                  <Printer size={16} /> Print
                </button>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-warm-gray">
                {kind === "pick" && "One combined list with quantities for each order."}
                {kind === "slips" && "Each package gets its own slip without prices."}
                {kind === "addresses" && "Destination addresses only. Postage must be purchased separately."}
                {" "}Printing leaves order status unchanged.
              </p>
            </>
          )}
        </div>
        {orderRows(shipped ? orders : ready)}
        {(shipped ? orders : ready).length === 0 && (
          <p className="p-8 text-center text-warm-gray">
            {shipped ? "No shipped orders yet." : "No orders ready to pack on this page."}
          </p>
        )}
      </section>
      {editing && <ShipmentDialog order={editing} demo={demo} onClose={() => setEditing(null)} onSaved={onSaved} />}
      <PrintBatch orders={selected} demo={demo} kind={kind} />
    </>
  );
}
