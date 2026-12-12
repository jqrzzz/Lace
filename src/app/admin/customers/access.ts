import { redirect } from "next/navigation";
import { getAdminActorFromCookies } from "@/lib/admin-auth";
import { getLaceDb } from "@/lib/db";
import { isLiveData } from "@/lib/lace/queries";
import { recentLimit, type RecentTask } from "./care";

// Layout and page can render in parallel. Gate service reads here too.
export async function customerAccess() {
  if (!isLiveData()) return { demo: true, owner: true, ownerId: null };
  const actor = await getAdminActorFromCookies();
  if (!actor || actor.id === "demo" || (actor.role !== "owner" && actor.role !== "staff")) redirect("/admin");
  const owner = actor.role === "owner";
  return { demo: false, owner, ownerId: owner ? actor.id : null };
}

export async function careHistory(ownerId: string | null, customerId: string): Promise<RecentTask[] | null> {
  if (!ownerId) return [];
  try {
    const db = getLaceDb();
    if (!db) return null;
    const { data, error } = await db.from("studio_follow_ups").select("id, status, title, updated_at, due_on")
      .eq("owner_id", ownerId).eq("source", "owner").eq("topic", "customer")
      .eq("details", "/admin/customers/" + customerId)
      .order("updated_at", {ascending: false}).order("id").limit(recentLimit);
    return error || !data ? null : data as RecentTask[];
  } catch { return null; }
}
