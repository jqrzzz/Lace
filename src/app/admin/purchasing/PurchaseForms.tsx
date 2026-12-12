"use client";

import { useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import { parseCents } from "@/lib/lace/catalog-values";
import { usd, type PurchasingAction, type PurchaseVariant, type Supplier } from "@/lib/lace/purchasing";

interface FormProps {
  busy: boolean;
  onCancel: () => void;
  onSubmit: (action: PurchasingAction) => void;
}

const panel = "rounded-2xl border border-border bg-white p-4 sm:p-6 text-sm text-ink";
const input = "block w-full min-w-0 mt-1.5 px-3 py-2.5 rounded-lg bg-ivory border border-border text-ink text-sm focus:outline-burgundy";
const maxCents = 99_999_999;
const maxLines = 50;

function Notes() {
  return (
    <label className="block">Internal notes (optional)
      <textarea name="notes" rows={2} maxLength={2000} className={input} />
    </label>
  );
}

function Actions({ busy, onCancel, label }: Pick<FormProps, "busy" | "onCancel"> & { label: string }) {
  return (
    <div className="flex flex-wrap justify-end gap-3">
      <button type="button" onClick={onCancel} className="rounded-lg border border-border px-4 py-2.5 hover:bg-cream">Cancel</button>
      <button type="submit" className="rounded-lg bg-burgundy text-white px-4 py-2.5 hover:bg-burgundy/90 disabled:opacity-60">
        {busy ? "Saving…" : label}
      </button>
    </div>
  );
}

function field(data: FormData, key: string) {
  return String(data.get(key) ?? "").trim();
}

export function SupplierForm({ busy, onCancel, onSubmit }: FormProps) {
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    onSubmit({
      type: "supplier",
      name: field(data, "name"),
      contact_name: field(data, "contact_name"),
      email: field(data, "email"),
      phone: field(data, "phone"),
      notes: field(data, "notes"),
    });
  }

  return (
    <form onSubmit={save} className={panel} aria-label="New supplier" aria-busy={busy}>
      <fieldset className="space-y-4 min-w-0" disabled={busy}>
        <div>
          <h2 className="text-2xl">New supplier</h2>
          <p className="mt-1 text-warm-gray">Save contact details for your records. No message will be sent.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>Supplier name
            <input name="name" required maxLength={120} pattern=".*\S.*" title="Enter the supplier’s name" autoComplete="organization" className={input} />
          </label>
          <label>Contact person (optional)
            <input name="contact_name" maxLength={120} autoComplete="name" className={input} />
          </label>
          <label>Email (optional)
            <input name="email" type="email" pattern=".+@.+\..+" maxLength={254} autoComplete="email" className={input} />
          </label>
          <label>Phone (optional)
            <input name="phone" type="tel" maxLength={50} autoComplete="tel" className={input} />
          </label>
        </div>
        <Notes />
        <Actions busy={busy} onCancel={onCancel} label="Save supplier" />
      </fieldset>
    </form>
  );
}

interface Line {
  variant: PurchaseVariant;
  quantity: string;
  cost: string;
}

function parseLine(line: Line) {
  const quantity = Number(line.quantity);
  const cents = parseCents(line.cost);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100_000 ||
      !cents || cents > maxCents) return null;
  return { variant_id: line.variant.id, quantity, unit_cost_cents: cents };
}

export function OrderForm({ suppliers, variants, initialVariantId, busy, onCancel, onSubmit }: FormProps & {
  suppliers: Supplier[];
  variants: PurchaseVariant[];
  initialVariantId?: string;
}) {
  const [lines, setLines] = useState<Line[]>(() => {
    const variant = variants.find((v) => v.id === initialVariantId);
    return variant ? [{ variant, quantity: "1", cost: "" }] : [];
  });
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const selected = new Set(lines.map((line) => line.variant.id));
  const terms = query.trim().toLowerCase().split(/\s+/);
  const matches = variants.filter((v) => {
    const text = [v.sku, v.name, v.color].join(" ").toLowerCase();
    return !selected.has(v.id) && terms.every((term) => text.includes(term));
  });
  const items = lines.map(parseLine).filter((item) => item !== null);
  const total = items.reduce((sum, item) => sum + item.quantity * item.unit_cost_cents, 0);
  const overBudget = total > maxCents;

  function changeLine(id: string, fields: Partial<Pick<Line, "quantity" | "cost">>) {
    setLines((rows) => rows.map((row) => row.variant.id === id ? { ...row, ...fields } : row));
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || overBudget) return;
    if (!lines.length) return setError("Add at least one color to the order.");
    if (items.length !== lines.length) return setError("Enter a positive unit cost of up to $999,999.99 with at most two decimal places.");
    const data = new FormData(event.currentTarget);
    onSubmit({
      type: "draft",
      supplier_id: field(data, "supplier_id"),
      expected_on: field(data, "expected_on"),
      notes: field(data, "notes"),
      items,
    });
  }

  return (
    <form onSubmit={save} onChange={() => setError("")} aria-label="New purchase order" aria-busy={busy} className={panel}>
      <fieldset disabled={busy} className="space-y-5 min-w-0">
        <div>
          <h2 className="text-2xl">New purchase order</h2>
          <p className="mt-1 text-warm-gray">Saving a draft leaves stock unchanged. Contact the supplier separately.</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="min-w-0">Supplier
            <select className={input} name="supplier_id" required defaultValue="">
              <option disabled value="">{suppliers.length ? "Choose supplier" : "Add a supplier first"}</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <label className="min-w-0">Expected arrival (optional)
            <input className={input} type="date" name="expected_on" min="1000-01-01" max="9999-12-31" />
          </label>
        </div>

        <div>
          <label>Add items
            <input
              type="search" className={input} placeholder="Search by product, color or SKU"
              value={query} onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
              disabled={lines.length >= maxLines}
            />
          </label>
          <div className="max-h-44 overflow-y-auto divide-y divide-border-light border-b border-border-light">
            {lines.length >= maxLines ? (
              <p className="py-3 text-warm-gray">This order has reached the limit of 50 colors.</p>
            ) : matches.length ? matches.map((v) => (
              <button
                type="button" key={v.id}
                onClick={() => {
                  setLines((rows) => [...rows, { variant: v, quantity: "1", cost: "" }]);
                  setQuery("");
                  setError("");
                }}
                className="flex w-full items-center gap-3 text-left hover:bg-cream px-2 py-2.5 focus-visible:outline-offset-[-2px]"
              >
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  {v.name} · {v.color}
                  <span className="block text-xs font-mono text-warm-gray">{v.sku}</span>
                </span>
                <span className={v.stock <= v.low_stock_alert ? "text-burgundy font-medium" : "text-warm-gray"}>
                  {v.stock} in stock
                </span>
                <span className="sr-only">Add item</span><Plus size={17} aria-hidden />
              </button>
            )) : <p className="py-3 text-warm-gray">{query ? "No more matching colors." : "No more colors available."}</p>}
          </div>
        </div>

        {lines.length > 0 && (
          <div>
            <h3 className="text-xl">Order items ({lines.length})</h3>
            <ul className="divide-y divide-border-light">
              {lines.map((line) => {
                const { variant: v } = line;
                const parsed = parseLine(line);
                return (
                  <li key={v.id} className="py-3 grid grid-cols-2 sm:grid-cols-[minmax(0,1fr)_6rem_8rem_auto] items-center gap-x-3 gap-y-2">
                    <div className="min-w-0 [overflow-wrap:anywhere]">
                      {v.name} · {v.color}
                      <span className="block text-xs font-mono text-warm-gray">{v.sku}</span>
                    </div>
                    <label className="text-xs">Quantity
                      <input
                        type="number" inputMode="numeric" min={1} max={100000} step={1} required
                        aria-label={`Quantity for ${v.sku}`} value={line.quantity} className={input}
                        onChange={(e) => changeLine(v.id, { quantity: e.target.value })}
                      />
                    </label>
                    <label className="text-xs">Unit cost (USD)
                      <input
                        inputMode="decimal" required placeholder="0.00" aria-label={`Unit cost for ${v.sku} in USD`}
                        value={line.cost} className={input} onChange={(e) => changeLine(v.id, { cost: e.target.value })}
                      />
                    </label>
                    <div className="flex items-center justify-end gap-1 flex-wrap">
                      <span className="tabular-nums text-xs">{parsed ? usd(parsed.quantity * parsed.unit_cost_cents) : "—"}</span>
                      <button
                        type="button" aria-label={`Remove ${v.sku}`} className="p-2 text-warm-gray hover:text-red-700"
                        onClick={() => { setLines((rows) => rows.filter((row) => row.variant.id !== v.id)); setError(""); }}
                      >
                        <Trash2 size={16} aria-hidden />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        <Notes />
        <p role="status" className="flex items-center justify-between gap-3 flex-wrap text-base font-medium">
          Order total (USD)
          <span className="tabular-nums">{items.length === lines.length ? usd(total) : "Awaiting item costs"}</span>
        </p>
        {(error || overBudget) && (
          <p role="alert" className="text-sm text-red-700">{overBudget ? "The order total cannot exceed $999,999.99." : error}</p>
        )}
        <Actions busy={busy} onCancel={onCancel} label="Save draft" />
      </fieldset>
    </form>
  );
}
