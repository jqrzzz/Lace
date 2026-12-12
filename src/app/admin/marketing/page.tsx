import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminActorFromCookies } from "@/lib/admin-auth";
import { getLaceDb, isLaceDbConfigured, type LaceServiceClient } from "@/lib/db";
import { parseCampaign, samples, type Campaign } from "@/lib/lace/marketing";
import Calendar from "./Calendar";

export const dynamic = "force-dynamic";

async function campaigns(db: LaceServiceClient, owner: string) {
  const rows: Campaign[] = [];
  let expected: number | undefined;
  do {
    const { data, count, error } = await db.from("marketing_campaigns")
      .select("id,revision,planned_on,collection,channel,stage,en_title,es_title,en_body,es_body", {count:"exact"})
      .eq("owner_id", owner).order("planned_on").order("id").range(rows.length, rows.length + 199);
    if (error || !data || count === null || (expected !== undefined && count !== expected) ||
        (!data.length && rows.length < count)) throw new Error("Incomplete calendar");
    expected = count;
    for (const row of data) {
      const campaign = parseCampaign(row);
      if (!campaign?.revision) throw new Error("Unexpected record");
      rows.push(campaign);
    }
  } while (rows.length < expected);
  if (expected !== new Set(rows.map(item => item.id)).size) throw new Error("Duplicate records");
  return rows;
}

export default async function MarketingPage() {
  const today = new Date().toISOString().slice(0,10);
  if (!isLaceDbConfigured()) return <Calendar today={today} initial={samples(today)} demo />;
  const actor = await getAdminActorFromCookies();
  if (!actor || actor.role !== "owner" || actor.id === "demo") redirect("/admin");
  const db = getLaceDb();
  const rows = db && await campaigns(db, actor.id).catch(() => null);
  if (!rows) return (
    <section className="rounded-xl bg-paper p-6">
      <h1 className="text-3xl">Calendar unavailable</h1>
      <p className="mt-2 mb-4">Check the studio connection and migration 0023, then reload.</p>
      <Link href="/admin/marketing" className="underline text-burgundy">Try again</Link>
    </section>
  );
  return <Calendar today={today} initial={rows} demo={false} />;
}
