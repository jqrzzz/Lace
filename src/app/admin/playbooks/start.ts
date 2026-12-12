"use server";

import { getConsoleModel } from "@/lib/agent/model-config";
import { actorLabel, getAdminActorFromCookies } from "@/lib/admin-auth";
import { createSession, writeAudit } from "@/lib/agent/store";
import { draftFor } from "./drafts";

// Called only on Send. Keep previous conversations out of this playbook,
// and leave the edited text for the normal, authenticated chat turn.
export async function startPlaybookSession(id: string) {
  const play = draftFor(id);
  if (!play || !getConsoleModel().ready) return null;
  const actor = await getAdminActorFromCookies();
  if (!actor || (actor.role !== "owner" && actor.role !== "staff")) return null;

  const label = actorLabel(actor);
  const session = await createSession({
    title: `Playbook: ${play.name}`,
    actor_label: label,
    channel: "console",
  });
  await writeAudit({
    actor_type: "user",
    actor_label: label,
    action: "playbook.session_created",
    entity_type: "playbook",
    entity_id: play.id,
    metadata: { session_id: session.id, name: play.name },
  });
  return session.id;
}

export async function startChatSession() {
  if (!getConsoleModel().ready) return null;
  const actor = await getAdminActorFromCookies();
  if (!actor || (actor.role !== "owner" && actor.role !== "staff")) return null;
  const session = await createSession({
    title: "Store conversation",
    actor_label: actorLabel(actor),
    channel: "console",
  });
  return session.id;
}
