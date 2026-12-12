import Link from "next/link";
import { redirect } from "next/navigation";
import { getLaceDb, isLaceDbConfigured } from "@/lib/db";
import { getAdminActorFromCookies } from "@/lib/admin-auth";
import { readCatalog } from "@/lib/lace/catalog-data";
import { stockRows, type latestCosts } from "@/lib/lace/studio-stock";
import { keys, readCosts, type CostCard } from "@/lib/lace/unit-costs";
import Planner from "./Planner";

export const dynamic = "force-dynamic";

async function load() {
  const { demo, products } = await readCatalog();
  const rows = stockRows(products);
  const cards: Record<string, CostCard> = {};
  const receipts: ReturnType<typeof latestCosts> = {};
  if (!demo) {
    const db = getLaceDb();
    if (!db) throw new Error("Missing connection");
    const [costs, latest] = await Promise.all([
      db.from("variant_costs").select(["variant_id", "revision", ...keys].join(","), { count: "exact" }),
      db.from("latest_received_costs").select("variant_id,unit_cost_cents,po_number,received_at", { count: "exact" }),
    ]);
    if (costs.error || latest.error || !costs.data || !latest.data ||
        costs.count !== costs.data.length || latest.count !== latest.data.length) throw new Error("Incomplete costs");
    for (const row of costs.data as unknown as { variant_id: string; revision: number }[]) {
      const values = readCosts(row);
      if (!values) throw new Error("Invalid costs");
      cards[row.variant_id] = { revision: row.revision, values };
    }
    for (const row of latest.data) {
      receipts[row.variant_id] = { cents: row.unit_cost_cents, po: row.po_number, date: row.received_at };
    }
  }
  return { rows, demo, cards, receipts };
}

export default async function MarginsPage({ searchParams }: { searchParams: Promise<{ sku?: string }> }) {
  if (isLaceDbConfigured()) {
    const actor = await getAdminActorFromCookies();
    if (actor?.role !== "owner" || actor.id === "demo") redirect("/admin");
  }
  const data = await load().catch(() => null);
  if (!data?.rows.length) return (
    <section className="rounded-2xl bg-paper border border-border p-6">
      <h1 className="text-3xl">Margins</h1>
      <p className="mt-3 text-sm">{data ? "Add a catalog color to plan its price." : "Couldn’t load costs and receipts. Check the database migrations and try again."}</p>
      <Link href="/admin" className="text-sm text-burgundy underline">Back to overview</Link>
    </section>
  );
  const { sku } = await searchParams;
  return <Planner key={sku} {...data} sku={sku} />;
}
