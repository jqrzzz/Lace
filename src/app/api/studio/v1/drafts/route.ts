import { authorizeStudio } from "@/lib/studio/access";
import { readStudioBody } from "@/lib/studio/body";
import { parseStudioDraft, queueStudioDraft, StudioDraftConflict } from "@/lib/studio/follow-ups";
import { studioError, studioResponse } from "@/lib/studio/response";

export async function POST(req: Request) {
  if (new URL(req.url).search) return studioError(400);
  try {
    const access = await authorizeStudio(req, "drafts");
    if (!access.ok) return studioError(access.status);
    const body = await readStudioBody(req);
    if (!body.ok) return studioError(body.status);
    const input = parseStudioDraft(body.value);
    if (!input) return studioError(400);
    const { id, duplicate } = await queueStudioDraft({ ownerId: access.ownerId, keyId: access.keyId, input });
    return studioResponse({ id, duplicate, effect: "draft_only" });
  } catch (error) {
    if (error instanceof StudioDraftConflict) return studioError(409);
    return studioError(503);
  }
}
