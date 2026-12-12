import { getLaceDb } from "@/lib/db";
import { getAdminActorFromCookies } from "@/lib/admin-auth";
import { historyLimit, parseStudioDraft, type FollowUp, type StudioDraft } from "./follow-ups-shared";

export { parseStudioDraft, type StudioDraft };

export class StudioDraftConflict extends Error {
  constructor() { super("This request ID was already used with different details."); }
}

// Only the authenticated connector adapter calls this. The transaction also
// verifies that the same key still belongs to the owner and permits drafts.
export async function queueStudioDraft({ ownerId, keyId, input }: {
  ownerId: string; keyId: string; input: StudioDraft;
}): Promise<{ id: string; duplicate: boolean }> {
  const draft = parseStudioDraft(input);
  const db = getLaceDb();
  if (draft && db && keyId && ownerId) {
    try {
      const { data, error } = await db.rpc("add_studio_follow_up", {
        p_owner: ownerId, p_key: keyId, p_draft: draft,
      });
      if (error?.code === "LC409") throw new StudioDraftConflict();
      if (!error && typeof data?.id === "string" && data.id && typeof data.duplicate === "boolean") {
        return { id: data.id, duplicate: data.duplicate };
      }
    } catch (err) {
      if (err instanceof StudioDraftConflict) throw err;
      // Do not surface provider errors or submitted text to a connector.
    }
  }
  throw new Error("Couldn’t confirm the draft.");
}

const columns = "id, source, topic, title, details, due_on, status, revision, created_at, updated_at";

export async function readFollowUps(): Promise<FollowUp[] | null> {
  const actor = await getAdminActorFromCookies();
  if (!actor || actor.role !== "owner" || actor.id === "demo") return null;
  const db = getLaceDb();
  if (!db) throw new Error("Studio unavailable.");
  const query = () => db.from("studio_follow_ups").select(columns, { count: "exact" }).eq("owner_id", actor.id);
  const active: FollowUp[] = [];
  let total: number | undefined;
  do {
    const { data, count, error } = await query().in("status", ["review", "todo"])
      .order("created_at").order("id").range(active.length, active.length + 249);
    if (error || !data || count === null || (total !== undefined && total !== count) ||
        (count && !data.length)) throw new Error("Incomplete follow-ups.");
    total = count;
    active.push(...data as FollowUp[]);
  } while (active.length < total);
  const history = await query().in("status", ["done", "dismissed"])
    .order("updated_at", { ascending: false }).order("id").limit(historyLimit);
  if (history.error || !history.data || history.count === null ||
      history.data.length !== Math.min(history.count, historyLimit)) throw new Error("Incomplete history.");
  const all = [...active, ...history.data as FollowUp[]];
  if (active.length !== total || new Set(all.map(row => row.id)).size !== all.length) throw new Error("Queue changed.");
  return all;
}
