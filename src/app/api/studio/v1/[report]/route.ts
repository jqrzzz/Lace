import { authorizeStudio } from "@/lib/studio/access";
import { scenarioInputs } from "@/lib/studio/report-schemas";
import { REPORTS, readStudioReport } from "@/lib/studio/reports";
import { studioError, studioResponse } from "@/lib/studio/response";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ report: string }> }) {
  const { report } = await params;
  const spec = REPORTS.find(r => r.scope === report);
  if (!spec) return studioError(404);
  const query = new URL(req.url).searchParams;
  if (query.size && spec.scope !== "finance") return studioError(400);
  const fields = Object.fromEntries(query);
  if (query.size !== Object.keys(fields).length) return studioError(400);
  if (fields.trialCents !== undefined && !/^[1-9]\d{0,7}$/.test(fields.trialCents)) return studioError(400);
  const scenario = scenarioInputs.safeParse({
    ...fields, ...(fields.trialCents && { trialCents: Number(fields.trialCents) }),
  });
  if (!scenario.success) return studioError(400);
  try {
    const access = await authorizeStudio(req, spec.scope);
    if (!access.ok) return studioError(access.status);
    return studioResponse(await readStudioReport(spec.name, { scenario: scenario.data }));
  } catch {
    return studioError(503);
  }
}
