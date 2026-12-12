import Link from "next/link";
import { redirect } from "next/navigation";
import { isLaceDbConfigured, getLaceDb } from "@/lib/db";
import { getAdminActorFromCookies } from "@/lib/admin-auth";
import { readCatalog } from "@/lib/lace/catalog-data";
import { stockRows } from "@/lib/lace/studio-stock";
import type { Hold, Movement } from "@/lib/lace/stock-holds";
import Inventory from "./Inventory";

export const dynamic = "force-dynamic";

async function load() {
  const { demo, products } = await readCatalog();
  const rows = stockRows(products);
  if (demo) return { demo, rows, holds: [], movements: [], total: 0 };
  const db = getLaceDb();
  if (!db) throw new Error("Missing connection");
  const [held, events] = await Promise.all([
    db.from("orders").select("id,order_number,inventory_issues:metadata->inventory_issues", { count: "exact" })
      .in("status", ["paid", "processing"]).not("metadata->inventory_issues->0", "is", null)
      .order("created_at").limit(50),
    db.from("stock_movements").select("sku,previous_stock,new_stock,source,reference,created_at")
      .order("id", { ascending: false }).limit(50),
  ]);
  if (held.error || !held.data || held.count === null || events.error || !events.data) throw new Error("Missing inventory");
  return { demo, rows, total: held.count, holds: held.data as Hold[], movements: events.data as Movement[] };
}

export default async function InventoryPage() {
  const live = isLaceDbConfigured();
  const actor = live ? await getAdminActorFromCookies() : null;
  if (live && (!actor || actor.role === "viewer" || actor.id === "demo")) redirect("/admin");
  const data = await load().catch(() => null);
  if (!data) return (
    <section className="p-6 rounded-2xl border border-border bg-paper">
      <h1 className="text-3xl">Inventory</h1>
      <p className="mt-3 text-sm">Couldn’t verify stock and holds. Check the database migrations and try again.</p>
      <Link href="/admin" className="text-sm text-burgundy underline">Back to overview</Link>
    </section>
  );
  return <Inventory {...data} owner={!live || actor?.role === "owner"} />;
}
