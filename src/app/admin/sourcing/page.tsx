import { redirect } from "next/navigation";
import { getAdminActorFromCookies } from "@/lib/admin-auth";
import { isLaceDbConfigured } from "@/lib/db";
import Sourcing from "./Sourcing";

export const dynamic = "force-dynamic";

export default async function SourcingPage() {
  if (isLaceDbConfigured()) {
    const actor = await getAdminActorFromCookies();
    if (actor?.role !== "owner" || actor.id === "demo") redirect("/admin");
  }
  return <Sourcing />;
}
