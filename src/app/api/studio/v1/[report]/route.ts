import { authorizeStudio } from "@/lib/studio/access";
import { REPORTS, readStudioReport } from "@/lib/studio/reports";
import { studioError, studioResponse } from "@/lib/studio/response";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ report: string }> }) {
  const { report } = await params;
  const spec = REPORTS.find(r => r.scope === report);
  if (!spec) return studioError(404);
  if (new URL(req.url).search) return studioError(400);
  try {
    const access = await authorizeStudio(req, spec.scope);
    if (!access.ok) return studioError(access.status);
    return studioResponse(await readStudioReport(spec.name));
  } catch {
    return studioError(503);
  }
}
