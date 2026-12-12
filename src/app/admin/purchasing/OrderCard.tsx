import Link from "next/link";
import { useState } from "react";
import { Printer } from "lucide-react";
import {
  purchaseDate, statusLabel, unitCount, usd,
  type OrderStatus, type PurchaseOrder, type PurchaseVariant, type PurchasingAction, type Supplier,
} from "@/lib/lace/purchasing";
import { cn } from "@/lib/utils";

const badges = {
  draft: "bg-cream text-warm-gray",
  ordered: "bg-amber-50 text-amber-900",
  received: "bg-emerald-50 text-emerald-800",
  cancelled: "bg-red-50 text-red-700",
};

export default function OrderCard({ order, supplier, variants, busy, demo, onSubmit, onPrint }: {
  order: PurchaseOrder;
  supplier: Supplier;
  variants: Map<string, PurchaseVariant>;
  busy: boolean;
  demo: boolean;
  onSubmit: (action: PurchasingAction) => void;
  onPrint: () => void;
}) {
  const [confirm, setConfirm] = useState<OrderStatus | null>(null);
  const { status } = order;
  const open = status === "draft" || status === "ordered";
  const units = unitCount(order);
  const date = order.received_at ?? order.cancelled_at ?? order.ordered_at ?? order.created_at;
  const primary = "bg-burgundy text-white px-4 py-2.5 rounded-lg hover:bg-burgundy/90 disabled:opacity-60";
  const action = status === "ordered" ? "received" : "ordered";
  const unitLabel = units + (units === 1 ? " unit" : " units");

  return (
    <article className="bg-white rounded-2xl border border-border text-sm [overflow-wrap:anywhere]" aria-label={order.po_number}>
      <header className="flex flex-wrap gap-3 justify-between items-start p-4 pb-3 sm:px-6 sm:pt-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl">{supplier.name}</h2>
            <span className={cn("px-2 py-1 text-xs font-medium rounded-md", badges[status])}>{statusLabel[status]}</span>
          </div>
          <p className="text-xs text-warm-gray mt-1">
            <span className="font-mono">{order.po_number}</span> · {purchaseDate(date)}
            {order.expected_on && open && <> · Expected {purchaseDate(order.expected_on)}</>}
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-base font-semibold tabular-nums">{usd(order.total_cents)}</p>
          <p className="text-xs text-warm-gray mt-1">{unitLabel}</p>
        </div>
      </header>

      <ul className="mx-4 sm:mx-6 divide-y divide-border-light border-y border-border-light">
        {order.purchase_order_items.map((item) => {
          const variant = variants.get(item.variant_id);
          return (
            <li key={item.variant_id} className="flex justify-between gap-3 items-center py-3">
              <div className="min-w-0">
                {variant && <p>{variant.name} · {variant.color}</p>}
                <p className="mt-1 text-xs text-warm-gray">
                  <span className="font-mono">{item.sku}</span>
                  {variant && <> · {variant.stock} on hand</>}
                </p>
                {status === "received" && variant && (
                  <Link className="inline-block text-xs mt-1 text-burgundy underline underline-offset-2"
                    href={"/admin/margins?sku=" + encodeURIComponent(variant.sku)}>Review margin</Link>
                )}
              </div>
              <div className="text-right tabular-nums">
                <p>{usd(item.quantity * item.unit_cost_cents)}</p>
                <p className="text-xs text-warm-gray mt-1">{item.quantity} × {usd(item.unit_cost_cents)}</p>
              </div>
            </li>
          );
        })}
      </ul>
      {order.notes && (
        <details className="my-3 mx-4 sm:mx-6 text-warm-gray">
          <summary className="text-xs cursor-pointer">Internal notes</summary>
          <p className="whitespace-pre-wrap mt-2">{order.notes}</p>
        </details>
      )}
      <fieldset disabled={busy} className="min-w-0 p-4 sm:px-6">
        {open && confirm ? (
          <div className="bg-ivory p-4 rounded-xl" role="group" aria-label="Confirm status change">
            <p className="font-medium">
              {confirm === "received" ? `Have all ${unitLabel} arrived?` :
                confirm === "cancelled" ? "Cancel this purchase order?" : "Already placed this order with the supplier?"}
            </p>
            <p className="mt-1 leading-relaxed text-warm-gray">
              {confirm === "received" ? `This adds every line to ${demo ? "sample" : "live"} stock once and closes the order. Wait for the full delivery before confirming.` :
                confirm === "cancelled" ? "This closes the record without changing stock. Contact the supplier separately to cancel an outside order." :
                "This records the order here. Nothing is sent or paid, and stock stays unchanged."}
            </p>
            <div className="flex gap-2 flex-wrap mt-3">
              <button type="button" className={primary} onClick={() => onSubmit({
                type: "transition", order_id: order.id, from: status, to: confirm,
              })}>
                {busy ? "Saving…" : confirm === "received" ? "Confirm receipt" :
                  confirm === "cancelled" ? "Confirm cancellation" : "Confirm ordered"}
              </button>
              <button type="button" className="px-3 py-2 text-warm-gray hover:text-ink" onClick={() => setConfirm(null)}>Go back</button>
            </div>
          </div>
        ) : (
          <div className="flex gap-3 flex-wrap items-center text-sm">
            <button type="button" className="inline-flex gap-2 items-center py-2 text-burgundy hover:underline mr-auto" onClick={onPrint}>
              <Printer size={16} aria-hidden /> Print PO
            </button>
            {open && (
              <>
                <button type="button" className="py-2 text-warm-gray hover:text-red-700" onClick={() => setConfirm("cancelled")}>
                  Cancel order
                </button>
                <button type="button" className={primary} onClick={() => setConfirm(action)}>
                  {status === "draft" ? "Mark ordered" : "Receive stock"}
                </button>
              </>
            )}
          </div>
        )}
      </fieldset>
    </article>
  );
}
