"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore, useTransition } from "react";
import type { FormEvent } from "react";
import { ChevronLeft, ChevronRight, Download, Plus, RotateCcw } from "lucide-react";
import { adminFetchJSON } from "@/lib/admin-fetch";
import {
  booksCsv, categories, monthBoundaries, parseExpense, summarizeBooks,
  type BooksMonth, type Expense,
} from "@/lib/lace/books-ledger";
import styles from "./Books.module.css";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const money = (value: number | null) => value === null ? "Unavailable" : usd.format(value / 100);
const shortDate = (value: string) =>
  new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

function download(report: BooksMonth) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([booksCsv(report)], { type: "text/csv;charset=utf-8" }));
  link.download = `lace-${report.demo ? "sample-" : ""}books-${report.month}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

// Only sample expenses are persisted in this tab. A memory fallback still
// allows a trial run when the browser has disabled session storage.
const memory = new Map<string, string>();
const changeEvent = "lace-demo-expenses";
function subscribe(notify: () => void) {
  window.addEventListener(changeEvent, notify);
  return () => window.removeEventListener(changeEvent, notify);
}
function read(key: string) {
  try {
    return memory.get(key) ?? sessionStorage.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}
function store(key: string, next: Expense[] | null) {
  const value = next ? JSON.stringify(next) : "";
  memory.set(key, value);
  try {
    if (next) sessionStorage.setItem(key, value);
    else sessionStorage.removeItem(key);
  } catch { /* demo remains available in memory */ }
  window.dispatchEvent(new Event(changeEvent));
}

function demoRows(report: BooksMonth, value: string | null, today: string) {
  if (!value) return report.expenses;
  try {
    const rows: Expense[] = JSON.parse(value);
    return rows.map(row => {
      if (!row.spent_on.startsWith(report.month)) throw new Error();
      const sample = report.expenses.find(e => e.id === row.id);
      const entry = sample ?? parseExpense({ ...row, amount: (row.amount_cents / 100).toFixed(2) }, today);
      return { ...entry, voided_at: row.voided_at ? "demo" : null };
    });
  } catch {
    return report.expenses;
  }
}

export default function Books({ report, today }: { report: BooksMonth; today: string }) {
  const { month, demo, orders } = report;
  const router = useRouter();
  const [pending, transition] = useTransition();
  const [formOpen, setFormOpen] = useState(false);
  const [confirmVoid, setConfirmVoid] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const entryId = useRef("");
  const key = "lace-demo-books-" + month;
  const stored = useSyncExternalStore(subscribe, () => demo ? read(key) : null, () => null);
  const expenses = demo ? demoRows(report, stored, today) : report.expenses;
  const summary = demo ? summarizeBooks(orders, expenses) : report.summary;
  const { start, end, lastDay } = monthBoundaries(month);
  const prev = new Date(Date.parse(start) - 86400000).toISOString().slice(0, 7);
  const next = end.slice(0, 7);
  const until = lastDay < today ? lastDay : today;
  const monthLabel = new Date(start).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    setNotice("");
    setError("");
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    entryId.current ||= crypto.randomUUID();
    const body = { ...fields, id: entryId.current };
    transition(async () => {
      try {
        const entry = parseExpense(body, until);
        if (entry.spent_on < start) throw new Error("Choose a date in the selected month.");
        if (demo) {
          store(key, [entry, ...expenses].sort((a, b) => b.spent_on.localeCompare(a.spent_on)));
        } else {
          await adminFetchJSON("/api/admin/books", {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
          });
          router.refresh();
        }
        entryId.current = "";
        setNotice(`${money(entry.amount_cents)} recorded for ${entry.vendor}.`);
        setFormOpen(false);
      } catch (error) {
        setError(error instanceof Error ? error.message : "Couldn’t record this payment.");
      }
    });
  }

  function voidEntry(id: string) {
    setNotice("");
    setError("");
    transition(async () => {
      try {
        if (demo) {
          store(key, expenses.map(e => e.id === id ? { ...e, voided_at: "demo" } : e));
        } else {
          await adminFetchJSON("/api/admin/books", {
            method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }),
          });
          router.refresh();
        }
        setConfirmVoid(null);
        setNotice("Expense voided and excluded from totals.");
      } catch (error) {
        setError(error instanceof Error ? error.message : "Couldn’t void this payment.");
      }
    });
  }

  return (
    <div className={styles.books}>
      <div className={styles.line}>
        <div>
          <h1>Books</h1>
          <p>Owner only · Monthly records in USD · UTC</p>
        </div>
        <div className={styles.actions}>
          <button type="button" onClick={() => download({ ...report, expenses, summary })} disabled={pending}>
            <Download size={16} /> Export CSV
          </button>
          <button type="button" className={styles.primary} disabled={pending}
            aria-expanded={formOpen} aria-controls="expense-form"
            onClick={() => { setFormOpen(!formOpen); setNotice(""); setError(""); }}>
            <Plus size={17} /> Record expense
          </button>
        </div>
      </div>

      {demo && (
        <div className={styles.demo}>
          <p>Sample books. Try an expense in this tab. Keep real financial details out of the demo.</p>
          <button type="button" disabled={pending} onClick={() => {
            store(key, null); setConfirmVoid(null); setFormOpen(false); setError("");
            setNotice("Sample entries restored for " + monthLabel + ".");
          }}>
            <RotateCcw size={14} /> Reset month
          </button>
        </div>
      )}

      <div className={styles.line}>
        <h2>{monthLabel}</h2>
        <form method="get" action="/admin/books" className={styles.controls}>
          {month > "1000-01" && <Link href={`?month=${prev}`} aria-label="Previous month"><ChevronLeft size={18} /></Link>}
          <input type="month" name="month" defaultValue={month} max={today.slice(0, 7)}
            min="1000-01" aria-label="Bookkeeping month" required />
          <button>View</button>
          {next <= today.slice(0, 7) && <Link href={`?month=${next}`} aria-label="Next month"><ChevronRight size={18} /></Link>}
        </form>
      </div>

      <form id="expense-form" hidden={!formOpen} onSubmit={add} className={styles.surface}>
        <h2>Record a payment</h2>
        <p>Enter a paid expense once. Purchase orders and estimated product costs never post here automatically.</p>
        {formOpen && (
          <fieldset className={styles.fields} disabled={pending}>
            <label>Payment date<input name="spent_on" type="date" min={start} max={until} defaultValue={until} required /></label>
            <label>Vendor<input name="vendor" maxLength={120} required placeholder="Supplier or payee" /></label>
            <label>Category
              <select name="category" required defaultValue="">
                <option value="" disabled>Choose a category</option>
                {categories.map(category => <option key={category}>{category}</option>)}
              </select>
            </label>
            <label>Amount (USD)<input name="amount" inputMode="decimal" required maxLength={11} placeholder="0.00" /></label>
            <label className={styles.wide}>Memo (optional)<input name="memo" maxLength={500} placeholder="Invoice number or purpose" /></label>
            <div className={styles.actions}>
              <button className={styles.primary}>{pending ? "Saving…" : "Save expense"}</button>
              <button type="button" onClick={() => { setFormOpen(false); setError(""); }}>Cancel</button>
            </div>
          </fieldset>
        )}
      </form>
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert" className={styles.warn}>{error}</p>}

      <div className={styles.grid}>
        <section className={styles.surface}>
          <h2>Receipts and costs</h2>
          <dl className={styles.totals}>
            <div><dt>Gross receipts · {orders.length} {orders.length === 1 ? "order" : "orders"}</dt><dd>{money(summary.grossCents)}</dd></div>
            <div className={styles.include}><dt>Includes shipping charged</dt><dd>{money(summary.shippingCents)}</dd></div>
            <div className={styles.include}><dt>Includes tax collected</dt><dd>{money(summary.taxCents)}</dd></div>
            <div><dt>Less recorded refunds</dt><dd>{money(summary.refundsCents)}</dd></div>
            <div><dt>Less tax after refunds</dt><dd>{money(summary.retainedTaxCents)}</dd></div>
            <div><dt>Less recorded expenses</dt><dd>{money(summary.expensesCents)}</dd></div>
            <div className={styles.total}><dt>Contribution</dt><dd>{money(summary.contributionCents)}</dd></div>
          </dl>
          <p>Contribution shows what remains after these deductions. Missing costs can make it higher than actual profit.</p>
        </section>
        <section className={styles.surface}>
          <h2>Expenses by category</h2>
          {summary.expensesCents === 0 ? <p>No payments recorded this month.</p> : (
            <dl className={styles.breakdown}>
              {Object.entries(summary.byCategory).sort((a, b) => b[1] - a[1]).map(([name, amount]) => (
                <div key={name}>
                  <dt>{name}</dt><dd>{money(amount)}</dd>
                  <span aria-hidden><span style={{ width: amount * 100 / summary.expensesCents + "%" }} /></span>
                </div>
              ))}
            </dl>
          )}
          <p>Include actual postage, payment fees and production costs when paid. Shipping charged to customers is part of receipts.</p>
        </section>
      </div>

      {summary.contributionCents === null && (
        <p className={styles.warn} role="status">
          {summary.refundsCents === null
            ? "Some refunds could not be verified. Check the orders against Stripe before using this report."
            : "A partial refund includes an unknown tax split. Check Stripe for the retained tax before calculating contribution."}
        </p>
      )}

      <section className={styles.surface}>
        <h2>Expense ledger</h2>
        <p>To correct a payment, void it and record the replacement. Voided entries remain in this list and stay out of totals and exports.</p>
        {expenses.map(entry => (
          <div className={styles.item} key={entry.id}>
            <span>{shortDate(entry.spent_on)}</span>
            <div className={styles.detail}>
              <strong>{entry.vendor}</strong>
              <p>{entry.category}{entry.memo ? " · " + entry.memo : ""}</p>
            </div>
            <strong>{entry.voided_at ? <s>{money(entry.amount_cents)}</s> : money(entry.amount_cents)}</strong>
            {entry.voided_at ? <span>Voided</span> :
              confirmVoid === entry.id ? (
                <div className={styles.actions}>
                  <button type="button" disabled={pending} onClick={() => voidEntry(entry.id)}>Confirm void</button>
                  <button type="button" disabled={pending} onClick={() => setConfirmVoid(null)}>Cancel</button>
                </div>
              ) : (
                <button type="button" disabled={pending} aria-label={`Void ${entry.vendor}, ${money(entry.amount_cents)}`}
                  onClick={() => { setConfirmVoid(entry.id); setError(""); }}>Void</button>
              )}
          </div>
        ))}
      </section>

      <section className={styles.surface}>
        <h2>Order receipts</h2>
        <p>Paid, processing, shipped, delivered and refunded USD orders appear in the month placed. Recorded Stripe refunds adjust that original month, even when recorded later. Reconcile other refunds and settlements in Stripe.</p>
        {report.excludedCurrencies > 0 && <p>{report.excludedCurrencies} orders in other currencies excluded.</p>}
        {!orders.length && <p>No qualifying orders for this month.</p>}
        {orders.map(o => (
          <div key={o.id} className={styles.item}>
            <span>{shortDate(o.created_at)}</span>
            <div className={styles.detail}>
              {o.order_number ? <Link href={`/admin/orders/${encodeURIComponent(o.order_number)}`}>{o.order_number}</Link> : "Order"}
              <p>{o.refunded === null ? "Refund information unavailable"
                : o.refunded > 0 ? `${o.refunded === o.total_cents ? "Full" : "Partial"} refund · ${money(o.refunded)}`
                : "No recorded refund"}</p>
            </div>
            <strong>{money(o.total_cents)}</strong>
          </div>
        ))}
      </section>
    </div>
  );
}
