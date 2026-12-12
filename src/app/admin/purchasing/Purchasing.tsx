"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { flushSync } from "react-dom";
import { Plus, RotateCcw, Search, UserPlus } from "lucide-react";
import { adminFetchJSON } from "@/lib/admin-fetch";
import { cn } from "@/lib/utils";
import {
  parsePurchasingAction, statusLabel, unitCount, usd,
  type PurchasingAction, type PurchasingData,
} from "@/lib/lace/purchasing";
import { getDemoSnapshot, readPurchasingDemo, savePurchasingDemo, simulatePurchase } from "@/lib/lace/purchasing-demo";
import { OrderForm, SupplierForm } from "./PurchaseForms";
import OrderCard from "./OrderCard";
import PrintOrder from "./PrintOrder";

function subscribeDemo(sync: () => void) {
  window.addEventListener("lace:purchasing-demo", sync);
  window.addEventListener("storage", sync);
  return () => {
    window.removeEventListener("lace:purchasing-demo", sync);
    window.removeEventListener("storage", sync);
  };
}

const empty = () => null;
const secondary = "inline-flex items-center gap-2 text-sm text-burgundy bg-white border border-border hover:border-burgundy rounded-xl px-4 py-2.5 disabled:opacity-50";
const primary = "inline-flex items-center gap-2 text-sm bg-burgundy hover:bg-burgundy/90 text-white rounded-xl px-4 py-2.5 disabled:opacity-50";
const messages = {
  supplier: "Supplier saved.", draft: "Draft saved. Contact the supplier separately.",
  ordered: "Order recorded. Stock is unchanged.", cancelled: "Order cancelled. Stock is unchanged.",
  received: "Receipt recorded. All units were added to stock.",
};

export default function Purchasing({ data, demo, sku }: { data: PurchasingData; demo: boolean; sku?: string }) {
  const router = useRouter();
  const snapshot = useSyncExternalStore(subscribeDemo, demo ? getDemoSnapshot : empty, empty);
  const ledger = useMemo(() => demo ? readPurchasingDemo(data.variants, snapshot) : data, [data, demo, snapshot]);
  const { suppliers, variants, orders } = ledger;
  const initialVariantId = variants.find((v) => v.sku === sku)?.id;
  const [form, setForm] = useState<"supplier" | "draft" | null>(initialVariantId && suppliers.length ? "draft" : null);
  const [tab, setTab] = useState<"orders" | "suppliers">("orders");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [limit, setLimit] = useState(10);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [refreshing, startRefresh] = useTransition();
  const [printId, setPrintId] = useState("");
  const feedback = useRef<HTMLDivElement>(null);
  const busy = saving || refreshing;
  const open = orders.filter((o) => o.status === "ordered");
  const supplierMap = new Map(suppliers.map((s) => [s.id, s]));
  const variantMap = new Map(variants.map((v) => [v.id, v]));
  const printOrder = orders.find((o) => o.id === printId);
  const search = (text: string) => text.toLowerCase().includes(query.toLowerCase().trim());
  const filteredOrders = orders.filter((order) => (!status || order.status === status) &&
    search([order.po_number, supplierMap.get(order.supplier_id)?.name, ...order.purchase_order_items.map((i) => i.sku)].join(" ")));
  const filteredSuppliers = suppliers.filter((s) => search([s.name, s.contact_name, s.email, s.phone].join(" ")));
  const total = tab === "orders" ? filteredOrders.length : filteredSuppliers.length;

  function showTab(next: typeof tab) {
    setTab(next);
    setStatus("");
    setQuery("");
    setLimit(10);
    setError("");
    setNotice("");
    setForm(null);
  }

  function showMessage() {
    requestAnimationFrame(() => feedback.current?.scrollIntoView({ block: "nearest" }));
  }

  async function submit(input: PurchasingAction) {
    if (busy) return;
    setError("");
    setNotice("");
    const action = parsePurchasingAction(input, demo);
    if (typeof action === "string") {
      setError(action);
      showMessage();
      return;
    }
    setSaving(true);
    try {
      if (demo) {
        const local = simulatePurchase(data.variants, readPurchasingDemo(data.variants), action);
        savePurchasingDemo(local);
      } else {
        await adminFetchJSON("/api/admin/purchasing", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(action),
        });
        startRefresh(() => router.refresh());
      }
      if (action.type !== "transition") showTab(action.type === "supplier" ? "suppliers" : "orders");
      const key = action.type === "transition" ? action.to : action.type;
      setNotice((demo ? "Demo only · " : "") + messages[key]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t save. Check the ledger before trying again.");
    } finally {
      setSaving(false);
      showMessage();
    }
  }

  function resetDemo() {
    if (!demo || !window.confirm("Reset the sample suppliers and purchase orders in this browser? This also clears all demo receipts.")) return;
    try {
      savePurchasingDemo(null);
      showTab("orders");
      setNotice("Demo reset. Starting stock restored.");
    } catch {
      setError("This browser couldn’t reset its local data.");
    }
  }

  return (
    <div className="max-w-6xl text-ink space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl mb-1">Purchasing</h1>
          <p className="text-sm text-warm-gray">Record supplier orders and receive stock. All costs are in USD.{" "}
            <Link href="/admin/sourcing" className="text-burgundy underline underline-offset-4">Plan sourcing</Link>
          </p>
        </div>
        {!form && (
          <div className="flex gap-2 flex-wrap">
            <button className={secondary} disabled={busy} onClick={() => { showTab("suppliers"); setForm("supplier"); }}>
              <UserPlus size={16} /> Add supplier
            </button>
            {suppliers.length > 0 && variants.length > 0 && (
              <button className={primary} disabled={busy} onClick={() => { showTab("orders"); setForm("draft"); }}>
                <Plus size={16} /> New order
              </button>
            )}
          </div>
        )}
      </header>
      {demo && (
        <div className="flex items-center justify-between flex-wrap gap-3 text-sm border border-amber-200 rounded-xl px-4 py-3 bg-amber-50 text-amber-900">
          <p><strong>Local demo.</strong> Use sample details only. Changes stay in this browser.</p>
          <button onClick={resetDemo} disabled={busy} className="inline-flex items-center gap-2 underline underline-offset-4">
            <RotateCcw size={14} /> Reset demo
          </button>
        </div>
      )}
      {!form && (
        <dl className="flex flex-wrap justify-between rounded-2xl border border-border bg-white gap-4 px-4 py-4 sm:px-6">
          {[
            ["On order", usd(open.reduce((sum, order) => sum + order.total_cents, 0))],
            ["Units due", open.reduce((sum, order) => sum + unitCount(order), 0)],
            ["Awaiting delivery", open.length],
            ["Draft orders", orders.filter((o) => o.status === "draft").length],
          ].map(([label, value]) => (
            <div key={label} className="min-w-[42%] sm:min-w-0">
              <dt className="text-xs text-warm-gray">{label}</dt>
              <dd className="mt-1 text-xl font-medium tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div ref={feedback} className="scroll-mt-20 empty:hidden">
        {notice && <p role="status" className="text-sm text-emerald-800 bg-emerald-50 p-3 rounded-lg">{notice}</p>}
        {error && <p role="alert" className="text-sm text-red-700 bg-red-50 p-3 rounded-lg">{error}</p>}
      </div>
      {form === "supplier" ? (
        <SupplierForm onCancel={() => showTab("suppliers")} onSubmit={submit} busy={busy} />
      ) : form === "draft" ? (
        <OrderForm suppliers={suppliers} variants={variants} initialVariantId={initialVariantId} onCancel={() => showTab("orders")} onSubmit={submit} busy={busy} />
      ) : (
        <>
          {!suppliers.length ? (
            <p className="text-sm text-warm-gray">Add your first supplier to start a purchase order.</p>
          ) : !variants.length && (
            <p className="text-sm text-warm-gray">Add a color in <Link className="underline text-burgundy" href="/admin/products">Products</Link> before creating your first order.</p>
          )}
          <div className="flex flex-wrap gap-3 items-center justify-between">
            <div className="flex gap-4 text-sm" role="group" aria-label="Purchasing views">
              {(["orders", "suppliers"] as const).map((key) => (
                <button key={key} aria-pressed={tab === key} onClick={() => showTab(key)}
                  className={cn("border-b-2 py-2", key === tab ? "text-burgundy border-burgundy font-medium" : "text-warm-gray border-transparent")}>
                  {key === "orders" ? "Purchase orders" : "Suppliers"}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 items-center w-full md:w-auto text-sm">
              <label className="relative flex-1 min-w-48">
                <Search size={16} className="absolute top-3 left-3 text-warm-gray" />
                <input type="search" aria-label={tab === "orders" ? "Search orders" : "Search suppliers"}
                  className="w-full rounded-xl border border-border bg-white pr-3 pl-9 py-2.5"
                  placeholder={tab === "orders" ? "PO, supplier or SKU" : "Supplier or contact"}
                  value={query} onChange={(e) => { setQuery(e.target.value); setLimit(10); }} />
              </label>
              {tab === "orders" && (
                <select className="rounded-xl bg-white border border-border p-2.5" aria-label="Filter by status"
                  value={status} onChange={(e) => { setStatus(e.target.value); setLimit(10); }}>
                  <option value="">All statuses</option>
                  {Object.entries(statusLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              )}
            </div>
          </div>
          <div className="space-y-4">
            {tab === "orders" ? filteredOrders.slice(0, limit).map((order) => (
              <OrderCard key={order.id + order.status} order={order} supplier={supplierMap.get(order.supplier_id)!}
                variants={variantMap} demo={demo} busy={busy} onSubmit={submit} onPrint={() => {
                  flushSync(() => setPrintId(order.id));
                  window.print();
                }} />
            )) : filteredSuppliers.slice(0, limit).map((s) => (
              <article className="rounded-2xl border border-border bg-white p-4 sm:p-6 text-sm [overflow-wrap:anywhere]" key={s.id}>
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <h2 className="text-2xl">{s.name}</h2>
                  <button className="text-burgundy underline underline-offset-4" onClick={() => { showTab("orders"); setQuery(s.name); }}>
                    View orders
                  </button>
                </div>
                <p className="mt-2">{[s.contact_name, s.email, s.phone].filter(Boolean).join(" · ") || "No contact information"}</p>
                {s.notes && <p className="mt-3 whitespace-pre-wrap text-warm-gray">{s.notes}</p>}
              </article>
            ))}
            {!total && <p className="p-5 text-sm text-warm-gray text-center">{
              query || status ? "No matches. Try a different search or status." : tab === "orders" ? "No purchase orders yet." : "No suppliers yet."
            }</p>}
            {total > limit && <button className={secondary} onClick={() => setLimit(limit + 10)}>Show more ({total - limit} left)</button>}
          </div>
        </>
      )}
      <PrintOrder order={printOrder} supplier={printOrder ? supplierMap.get(printOrder.supplier_id) : undefined} variants={variantMap} demo={demo} />
    </div>
  );
}
