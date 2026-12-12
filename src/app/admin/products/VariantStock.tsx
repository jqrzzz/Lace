"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Plus, Save } from "lucide-react";
import { useReceivedUnits } from "../useDemoReceipts";
import { useAdminActor } from "../AdminContext";
import type { CatalogProduct, CatalogVariant } from "@/lib/lace/catalog-data";
import { skuFor } from "@/lib/lace/catalog-values";
import { adminFetchJSON } from "@/lib/admin-fetch";
import { formatPrice } from "@/lib/utils";
import { colorHexFor } from "@/lib/product-colors";

export default function VariantStock({ product, demo }: { product: CatalogProduct; demo: boolean }) {
  const { actor } = useAdminActor();
  const editable = !demo && actor?.role === "owner" && actor.id !== "demo";
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState("");
  const received = useReceivedUnits(demo);
  const variants = product.product_variants.map(v => ({ ...v, stock: v.stock + received(v.sku) }));
  return (
    <section className="rounded-2xl border border-border bg-white p-4 sm:p-6" aria-labelledby="stock-heading">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
        <h2 id="stock-heading" className="text-2xl">Stock by color</h2>
        {editable && (
          <button
            type="button"
            className="flex items-center gap-1 text-sm text-burgundy rounded-lg border border-border px-3 py-2"
            onClick={() => { setAdding(!adding); setNotice(""); }}
            aria-expanded={adding}
          >
            {!adding && <Plus size={16} />}{adding ? "Cancel" : "Add color"}
          </button>
        )}
      </div>
      <p className="text-xs text-warm-gray leading-relaxed">
        Product price for all colors is {formatPrice(product.price_cents / 100)}.
        {editable && " Save one row at a time. Zero disables checkout for that color, including pre-orders."}
      </p>
      {!demo && variants.some((v) => v.stock === 999) && (
        <p className="mt-3 text-sm text-amber-900 bg-amber-50 p-3 rounded-lg">
          Some counts are 999, the original pre-order placeholder. Verify them before accepting orders.
        </p>
      )}
      {notice && <p className="text-sm text-emerald-700 mt-3" role="status">{notice}</p>}
      <div className="mt-4 divide-y divide-border-light">
        {editable && adding && (
          <StockRow product={product} editable onAdded={(color) => {
            setNotice(`${color} added.`);
            setAdding(false);
          }} />
        )}
        {variants.map((v) => (
          <StockRow key={demo ? v.id + "-" + v.stock : v.id} product={product} variant={v} editable={editable} />
        ))}
        {!variants.length && !adding && <p className="text-sm text-warm-gray">No colors yet.</p>}
      </div>
    </section>
  );
}

function StockRow({ product, variant, editable, onAdded }: {
  product: CatalogProduct;
  variant?: CatalogVariant;
  editable: boolean;
  onAdded?: (color: string) => void;
}) {
  const router = useRouter();
  const [color, setColor] = useState(variant?.variant_name ?? "");
  const [stock, setStock] = useState(String(variant?.stock ?? 0));
  const [alert, setAlert] = useState(String(variant?.low_stock_alert ?? 3));
  const [inherit, setInherit] = useState(false);
  const [version, setVersion] = useState(variant?.updated_at ?? product.updated_at);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const dirty = !variant || String(variant.stock) !== stock || String(variant.low_stock_alert) !== alert || inherit;
  const input = "block mt-1 w-full px-3 py-2 text-sm text-ink bg-ivory border border-border rounded-lg disabled:bg-cream";

  async function save() {
    if (!editable || !dirty || busy) return;
    setBusy(true);
    setSaved("");
    setError("");
    try {
      const { data } = await adminFetchJSON<{ updated_at: string }>(
        `/api/admin/products/${encodeURIComponent(product.slug)}/variants`, {
          method: variant ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...(variant ? { id: variant.id, inherit } : { variant_name: color }),
            updated_at: version, stock: Number(stock), low_stock_alert: Number(alert),
          }),
        },
      );
      setVersion(data.updated_at);
      setSaved(`${color} saved.`);
      setInherit(false);
      onAdded?.(color.trim());
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t verify the change. Reload to check stock.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="py-4 last:pb-0"
      onSubmit={(e) => { e.preventDefault(); void save(); }}
      onChange={() => { setError(""); setSaved(""); }}
    >
      <fieldset disabled={!editable || busy} className="grid grid-cols-2 sm:grid-cols-[minmax(0,1fr)_6rem_7rem_auto] items-end gap-3 text-xs text-warm-gray">
        <div className="col-span-2 sm:col-span-1 self-center">
          {variant ? (
            <div className="flex items-center gap-2">
              <span className="size-5 border border-black/20 rounded-full shrink-0" style={{ backgroundColor: colorHexFor(color) }} />
              <span className="text-sm text-ink [overflow-wrap:anywhere]">{color}</span>
            </div>
          ) : (
            <label>Color name<input required maxLength={60} value={color} onChange={(e) => setColor(e.target.value)} className={input} /></label>
          )}
          <p className="mt-1 break-all font-mono">{variant?.sku ?? skuFor(product.slug, color)}</p>
        </div>
        <label>Units
          <input className={input} aria-label={`Units for ${color || "new color"}`} type="number" inputMode="numeric" required min={0} max={2147483647} value={stock} onChange={(e) => setStock(e.target.value)} />
        </label>
        <label>Low at
          <input className={input} aria-label={`Low stock alert for ${color || "new color"}`} type="number" inputMode="numeric" required min={0} max={2147483647} value={alert} onChange={(e) => setAlert(e.target.value)} />
        </label>
        {editable && (
          <button type="submit" aria-label={variant ? `Save ${color}` : "Save new color"} disabled={!dirty}
            className="col-span-2 sm:col-span-1 flex justify-center items-center gap-2 min-h-10 bg-burgundy text-white rounded-lg px-4 disabled:opacity-50">
            <Save size={14} /> {busy ? "Saving…" : "Save"}
          </button>
        )}
        {variant?.price_cents != null && (
          <label className="col-span-full text-amber-900 bg-amber-50 rounded-lg p-3">
            <input type="checkbox" className="accent-burgundy mr-2" checked={inherit} onChange={(e) => setInherit(e.target.checked)} />
            Remove the {formatPrice(variant.price_cents / 100)} override and use the product price. Conflicting prices prevent checkout.
          </label>
        )}
      </fieldset>
      {error && <p role="alert" className="text-sm text-red-700 mt-2">{error}</p>}
      {saved && <p role="status" className="text-xs text-emerald-700 mt-2">{saved}</p>}
    </form>
  );
}
