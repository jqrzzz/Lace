import type { NextRequest } from "next/server";
import { getAdminActor } from "@/lib/admin-auth";
import { isLaceDbConfigured } from "@/lib/db";
import { REPORTS, readStudioReport } from "@/lib/studio/reports";
import { formatStudioBrief } from "@/lib/studio/export";
import { fail, ok } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const demo = !isLaceDbConfigured();
  if (!demo) {
    const actor = await getAdminActor(req);
    if (!actor) return fail("Please sign in.", { status: 401 });
    if (actor.role !== "owner" || actor.id === "demo") return fail("Only owners can prepare exports.", { status: 403 });
  }
  const selected = req.nextUrl.searchParams.get("reports")?.split(",") ?? [];
  const reports = REPORTS.filter(r => selected.includes(r.scope));
  if (req.nextUrl.searchParams.size !== 1 || !reports.length || reports.length !== selected.length) return fail("Choose valid reports.", { status: 400 });
  const parts = await Promise.all(reports.map(async r => ({
    scope: r.scope, report: await readStudioReport(r.name, { allowDemo: demo }).catch(() => null),
  })));
  if (parts.every(p => p.report === null)) return fail("Couldn’t load these reports. Try again.", { status: 503 });
  const partial = parts.some(({ report }) => !report ||
    ("projectedSkus" in report && !!(report.missingCosts || report.priceIssues)) ||
    ("shipping" in report && (!report.shipping || !report.giving || !report.stock || !report.work)));
  const response = ok({ text: formatStudioBrief(parts, demo), partial, demo });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
