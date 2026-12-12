import { validScopes } from "@/lib/studio/access-types";
import { actionSchema, studioOrigin } from "@/lib/studio/openapi";
import { studioError, studioResponse } from "@/lib/studio/response";

export const dynamic = "force-dynamic";

// Public documentation only. The chosen paths affect discovery alone.
// Server-side scope checks run independently for each authenticated call.
export function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  if (params.size > 1 || (params.size && !params.has("scopes"))) return studioError(400);
  const scopes = (params.get("scopes") ?? "operations,restock,sales").split(",");
  if (!validScopes(scopes)) return studioError(400);
  return studioResponse(actionSchema(scopes, studioOrigin()));
}
