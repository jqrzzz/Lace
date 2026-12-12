import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminActorFromCookies } from "@/lib/admin-auth";
import { isLaceDbConfigured } from "@/lib/db";
import { planStock } from "@/lib/lace/replenishment";
import { getRestockSnapshot } from "@/lib/lace/replenishment-data";
import RestockPlanner from "./RestockPlanner";

export const dynamic = "force-dynamic";

export default async function ReplenishmentPage() {
  const live = isLaceDbConfigured();
  const actor = live ? await getAdminActorFromCookies() : null;
  if (live && (actor?.id === "demo" || (actor?.role !== "staff" && actor?.role !== "owner"))) {
    redirect("/admin");
  }
  const snapshot = await getRestockSnapshot({ allowDemo: !live }).then(data => {
    // Validate the full snapshot here so a broken feed never renders as zero.
    planStock(data);
    return data;
  }).catch(() => null);

  if (!snapshot) return (
    <section className="bg-paper rounded-2xl border border-border p-6">
      <h1 className="text-3xl text-ink">Restock planner unavailable</h1>
      <p className="text-sm text-warm-gray my-3">Couldn’t verify sales, stock and incoming units. Check the connection and the replenishment migration.</p>
      <Link className="text-sm text-burgundy underline" href="/admin/inventory">Check inventory</Link>
    </section>
  );
  return <RestockPlanner snapshot={snapshot} owner={!live || actor?.role === "owner"} />;
}
