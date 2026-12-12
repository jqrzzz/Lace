"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminFetchJSON } from "@/lib/admin-fetch";
import { allocationPlan, type Hold } from "@/lib/lace/stock-holds";
import type { StockRow } from "@/lib/lace/studio-stock";

export default function HeldOrder({ hold, rows, owner }: { hold: Hold; rows: StockRow[]; owner: boolean }) {
  const router = useRouter();
  const [matches, setMatches] = useState<Record<string, string>>({});
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [released, setReleased] = useState(false);
  const [error, setError] = useState("");
  const plan = allocationPlan(hold.inventory_issues, rows, matches);
  const ready = !!plan?.length && !plan.some(item => item.shortage);
  async function release() {
    if (!ready || busy || !review) return;
    setBusy(true); setError("");
    try {
      await adminFetchJSON<{ number: string }>("/api/admin/inventory", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order: hold.id, confirmed: true, matches }),
      });
      setReleased(true);
      router.refresh();
    } catch (e) {
      setReview(false);
      setError(e instanceof Error ? e.message : "Couldn’t verify allocation. Reload and check stock.");
    } finally { setBusy(false); }
  }
  return (
    <article className="mt-4 pt-4 border-t border-border space-y-3 text-sm">
      <Link className="text-burgundy font-medium underline" href={"/admin/orders/" + encodeURIComponent(hold.order_number)}>{hold.order_number}</Link>
      {released ? <p role="status">Stock assigned. Check the shipping queue for this order.</p> : <>
        {hold.inventory_issues.map(line => (
          <div key={line.order_item_id} className="flex flex-wrap items-center gap-2 mt-2">
            <span>{line.shortfall} × {[line.name, line.variant_name, line.sku].filter(Boolean).join(" · ")}</span>
            {line.reason !== "short_stock" && (owner ? (
              <label className="min-w-0 text-xs text-warm-gray">
                Match the purchased color
                <select className="block max-w-full mt-1 rounded-lg border border-border bg-paper p-2 text-sm"
                  disabled={busy || review} value={matches[line.order_item_id] ?? ""} onChange={e => {
                    const next = { ...matches };
                    if (!e.target.value) delete next[line.order_item_id];
                    else next[line.order_item_id] = e.target.value;
                    setMatches(next); setError("");
                  }}>
                  <option value="">Choose an exact match</option>
                  {rows.map(v => <option key={v.id} value={v.id}>{v.name} · {v.color} · {v.sku} ({v.stock})</option>)}
                </select>
              </label>
            ) : <span>Owner match required</span>)}
          </div>
        ))}
        {plan?.map(({ row, units, shortage }) => (
          <p key={row.id} className="text-sm text-warm-gray">
            {row.sku} · {row.stock} available · {units} needed
            {shortage > 0 && <> · Short by {shortage} {owner &&
              <Link className="text-burgundy underline" href={"/admin/purchasing?sku=" + encodeURIComponent(row.sku)}>Restock</Link>}</>}
          </p>
        ))}
        {owner ? <>
          {review && ready && <p>Confirm the exact colors above. This deducts the remaining units and releases the order for packing.</p>}
          <div className="flex flex-wrap gap-4">
            <button disabled={!ready || busy} className="bg-burgundy rounded-xl text-white px-4 py-3 disabled:opacity-50"
              onClick={() => review ? void release() : setReview(true)}>
              {busy ? "Assigning…" : review && ready ? "Confirm and release" : "Review allocation"}
            </button>
            {review && <button disabled={busy} onClick={() => setReview(false)}>Cancel</button>}
          </div>
          {error && <p role="alert" className="text-burgundy">{error}</p>}
        </> : <p className="text-warm-gray">An owner must confirm the stock before this order can ship.</p>}
      </>}
    </article>
  );
}
