import { redirect } from "next/navigation";
import { getAdminActorFromCookies } from "@/lib/admin-auth";
import { isLaceDbConfigured } from "@/lib/db";
import { listApprovals } from "@/lib/lace/queries";
import ApprovalsQueue from "./ApprovalsQueue";

export const dynamic = "force-dynamic";

export default async function ApprovalsPage() {
  if (isLaceDbConfigured()) {
    const actor = await getAdminActorFromCookies();
    if (!actor) redirect("/login?next=/admin/approvals");
    if (actor.role !== "owner" && actor.role !== "staff") redirect("/?notice=admin-access-needed");
  }
  const [pending, approved, denied] = await Promise.all([
    listApprovals("pending"),
    listApprovals("approved"),
    listApprovals("denied"),
  ]);

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-heading text-3xl text-charcoal mb-1">Approvals</h1>
        <p className="text-sm text-warm-gray">
          Review Vela’s proposals before they run. Only an owner can approve refunds and other money actions.
        </p>
      </div>

      <ApprovalsQueue
        initialPending={pending}
        initialApproved={approved}
        initialDenied={denied}
      />
    </div>
  );
}
