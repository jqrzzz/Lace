// Server-side gate for every /admin/* page. Validates the actor
// against lace.app_users via the Supabase auth cookie and redirects
// when missing. Renders the client AdminShell only after.

import SiteDocument, { metadata as siteMetadata } from "../SiteDocument";
import { privateMetadata } from "@/lib/seo";
import { redirect } from "next/navigation";
import { getAdminActorFromCookies } from "@/lib/admin-auth";
import { isLaceDbConfigured } from "@/lib/db";
import AdminShell from "./AdminShell";

export const metadata = { ...siteMetadata, ...privateMetadata("Studio | Lace by La Luz") };
export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <SiteDocument lang="en"><StudioGate>{children}</StudioGate></SiteDocument>;
}

async function StudioGate({
  children,
}: {
  children: React.ReactNode;
}) {
  // In zero-config dev the DB isn't wired — fall back to a non-blocking
  // demo actor so the admin still renders. Production has the DB so this
  // branch never runs there.
  if (!isLaceDbConfigured()) {
    return (
      <AdminShell
        initialActor={{
          id: "demo",
          auth_user_id: null,
          email: "demo@local",
          name: "Demo Owner",
          role: "owner",
          confirm_money_actions: true,
          confirm_destructive: true,
          daily_briefing_enabled: false,
        }}
        isPrelaunch={true}
      >
        {children}
      </AdminShell>
    );
  }

  const actor = await getAdminActorFromCookies();
  if (!actor) {
    redirect("/login?next=/admin");
  }
  if (actor.role === "viewer") {
    redirect("/?notice=admin-access-needed");
  }

  // Banner shows in zero-config + when payment is unwired. Once both
  // Stripe and Supabase env are present, the loop is closed → banner
  // hides automatically. Client can also dismiss it.
  const isPrelaunch =
    !isLaceDbConfigured() || !process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET;

  return (
    <AdminShell initialActor={actor} isPrelaunch={isPrelaunch}>
      {children}
    </AdminShell>
  );
}
