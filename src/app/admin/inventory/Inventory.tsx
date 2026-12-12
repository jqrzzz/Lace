"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, CheckCircle2, CircleAlert, PackageOpen, Search } from "lucide-react";
import { colorHexFor } from "@/lib/product-colors";
import { cn } from "@/lib/utils";
import type { StockRow } from "@/lib/lace/studio-stock";
import type { Hold, Movement } from "@/lib/lace/stock-holds";
import { useDemoReceipts } from "../useDemoReceipts";
import HeldOrder from "./HeldOrder";

type Props = {
  rows: StockRow[]; owner: boolean; demo: boolean;
  movements: Movement[]; holds: Hold[]; total: number;
};
const filters = ["All colors", "Low stock", "Sold out", "Inactive"] as const;
const panel = "bg-paper rounded-2xl border border-border p-4 sm:p-6 min-w-0";
const link = "text-burgundy font-medium hover:underline underline-offset-4";
const labels = { sale: "Sale", receipt: "Receipt", opening: "Opening", adjustment: "Adjusted", allocation: "Hold released" };
const when = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

export default function Inventory({ rows, movements, holds, total, demo, owner }: Props) {
  const [filter, setFilter] = useState<typeof filters[number]>("All colors");
  const [search, setSearch] = useState("");
  const receipts = useDemoReceipts(demo);
  const log = [...movements];
  const stock = rows.map(row => ({ ...row }));
  for (const order of receipts) {
    for (const item of order.purchase_order_items) {
      const v = stock.find(row => row.id === item.variant_id);
      if (!v) continue;
      log.unshift({ sku: v.sku, previous_stock: v.stock, new_stock: v.stock + item.quantity,
        created_at: order.received_at!, reference: order.po_number, source: "receipt" });
      v.stock += item.quantity;
    }
  }
  const active = stock.filter(row => row.active);
  const low = (v: StockRow) => v.active && v.stock > 0 && v.stock <= v.low_stock_alert;
  const out = (v: StockRow) => v.active && !v.stock;
  const visible = stock.filter(row => {
    if (filter === "Inactive" && row.active) return false;
    if (filter === "Low stock" && !low(row)) return false;
    if (filter === "Sold out" && !out(row)) return false;
    return [row.sku, row.name, row.color].join(" ").toLowerCase().includes(search.trim().toLowerCase());
  }).sort((a,b) => Number(b.active) - Number(a.active) || a.stock - b.stock || a.sku.localeCompare(b.sku));
  const status = [
    [active.reduce((sum, row) => sum + row.stock, 0), "Active units", "All colors"],
    [active.filter(low).length, "Low stock", "Low stock"],
    [active.filter(out).length, "Sold out", "Sold out"],
  ] as const;

  return (
    <div className="max-w-7xl mx-auto space-y-5 text-ink tabular-nums [overflow-wrap:anywhere]">
      <header className="flex gap-3 flex-wrap justify-between items-center">
        <div>
          <h1 className="text-[clamp(2.25rem,4vw,3rem)] tracking-tight leading-none">Inventory</h1>
          <p className="mt-2 text-sm text-warm-gray">{demo ? "Sample stock with receipts saved in this browser." : "Stock by color, paid orders on hold and recent changes."}</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Link className={link} href="/admin/replenishment">Plan a restock →</Link>
          {owner && <Link href="/admin/purchasing" className="inline-flex items-center gap-2 bg-burgundy rounded-xl text-white text-sm px-4 py-3">
            <PackageOpen size={17}/> Purchasing
          </Link>}
        </div>
      </header>
      <div className="grid gap-2.5 sm:gap-4 grid-cols-2 sm:grid-cols-4">
        {status.map(([value, label, target]) => (
          <button key={label} className={cn(panel, "text-left hover:border-rose-gold transition-colors")}
            onClick={() => { setSearch(""); setFilter(target); }}>
            <span className="flex gap-1 items-center justify-between text-xs sm:text-sm text-warm-gray">{label}<ArrowUpRight size={15}/></span>
            <strong className="block mt-1 text-[1.8rem] font-medium tracking-tight">{value.toLocaleString("en-US")}</strong>
          </button>
        ))}
        <a href="#holds" className="rounded-2xl bg-linear-to-br from-[#763148] to-[#401627] text-white p-4 sm:p-6">
          <span className="flex gap-1 items-center justify-between text-xs sm:text-sm text-[#f7e5cd]">Stock holds<ArrowUpRight size={15}/></span>
          <strong className="block mt-1 text-[1.8rem] font-medium tracking-tight">{total}</strong>
        </a>
      </div>
      <section id="holds" className={cn(panel, "scroll-mt-24")}>
        <div className="flex flex-wrap justify-between gap-2 items-center text-sm">
          <span className="inline-flex items-center gap-2">
            {total ? <CircleAlert className="text-burgundy" size={18}/> : <CheckCircle2 className="text-[#478676]" size={18}/>}
            {total ? "Paid orders awaiting stock · Oldest first" : "No paid orders on stock hold"}
          </span>
          <Link className={link} href="/admin/shipping">Open shipping →</Link>
        </div>
        {total > holds.length && <p className="mt-2 text-xs">Showing the first {holds.length} of {total} orders.</p>}
        {holds.map(h => <HeldOrder key={h.id} hold={h} rows={stock} owner={owner}/>)}
      </section>
      <div className="grid gap-5 items-start xl:grid-cols-[1.8fr_1fr]">
        <section className={panel}>
          <div className="flex gap-3 items-center flex-wrap justify-between">
            <h2 className="text-3xl tracking-tight">Stock by color</h2>
            <label className="flex min-w-0 items-center gap-2 rounded-xl px-3 border border-border focus-within:border-burgundy">
              <Search size={16}/><input aria-label="Find a color, SKU or veil" className="min-w-0 w-full py-2.5 text-sm" type="search"
                placeholder="Find a color, SKU or veil" value={search} onChange={e => setSearch(e.target.value)}/>
            </label>
          </div>
          <div className="flex flex-wrap gap-1.5 my-4">
            {filters.map(f => <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f}
              className="text-xs px-3 py-2.5 border border-border rounded-xl aria-pressed:bg-[#642639] aria-pressed:text-white">{f}</button>)}
          </div>
          {!demo && active.some(v => v.stock === 999) && <p className="text-sm bg-burgundy/5 rounded-lg p-3 mb-4">Verify any starting count of 999 against physical inventory before taking orders.</p>}
          {!visible.length && <p role="status" className="text-sm text-warm-gray">No matching colors.</p>}
          {visible.map(v => (
            <div key={v.id} className="grid grid-cols-[auto_1fr_auto] gap-x-3 gap-y-2.5 py-4 border-t border-border-light items-center text-sm">
              <span aria-hidden style={{ background: colorHexFor(v.color) }} className="size-7 rounded-full border border-border shadow-inner" />
              <div className="min-w-0">
                <p className="font-medium">{v.name} · {v.color}</p>
                <p className="text-xs text-warm-gray mt-1">{v.sku}{v.preorder && " · Preorder"}</p>
              </div>
              <div className="text-right">
                <p className={cn("font-medium", (low(v) || out(v)) && "text-burgundy")}>
                  {!v.active ? v.stock + " · Inactive" : out(v) ? "Sold out" : v.stock + (low(v) ? " · Low" : " on hand")}
                </p>
                <p className="text-xs text-warm-gray mt-1">Alert at {v.low_stock_alert}</p>
              </div>
              <div className="col-span-3 flex flex-wrap gap-x-5 gap-y-1 text-xs sm:pl-10">
                <Link className={link} href={"/admin/products/" + encodeURIComponent(v.slug) + "/edit"}>{owner ? "Review count" : "View product"}</Link>
                {owner && <>
                  <Link className={link} href={"/admin/purchasing?sku=" + encodeURIComponent(v.sku)}>Restock</Link>
                  <Link className={link} href={"/admin/margins?sku=" + encodeURIComponent(v.sku)}>Plan price</Link>
                </>}
              </div>
            </div>
          ))}
        </section>
        <section className={panel}>
          <h2 className="text-3xl tracking-tight">Stock history</h2>
          <p className="text-xs text-warm-gray mt-2 mb-4">{demo ? "Sample deliveries in this browser · UTC" : "Latest 50 changes across all colors · UTC"}</p>
          {!log.length && <p className="text-sm text-warm-gray">{demo ? "Receive a sample purchase order to see how the stock count changes." : "No changes recorded yet."}</p>}
          {log.slice(0,50).map((event, i) => {
            const delta = event.new_stock - event.previous_stock;
            return (
              <div key={i} className="border-t border-border-light py-3 space-y-1 text-sm">
                <div className="flex justify-between items-center gap-2 font-medium">
                  <span>{event.sku}</span>
                  <span className="text-burgundy">{event.source === "opening" ? event.new_stock : (delta > 0 ? "+" : "") + delta}</span>
                </div>
                <p className="text-xs text-warm-gray">{labels[event.source]} {event.reference}
                  {event.source !== "opening" && " · " + event.previous_stock + " → " + event.new_stock}</p>
                <time className="text-xs text-warm-gray" dateTime={event.created_at}>{when.format(new Date(event.created_at))}</time>
              </div>
            );
          })}
        </section>
      </div>
    </div>
  );
}
