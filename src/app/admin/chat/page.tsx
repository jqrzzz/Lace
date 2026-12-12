import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, BookOpen } from "lucide-react";
import VelaAvatar from "@/components/ui/VelaAvatar";
import { getAdminActorFromCookies } from "@/lib/admin-auth";
import { getOperationsBrief } from "@/lib/lace/operations-brief";
import { isLiveData, listMessages, listSessions } from "@/lib/lace/queries";
import { draftFor } from "../playbooks/drafts";
import AgentChat, { PlaybookDraft } from "./AgentChat";
import OperationsPanel from "./OperationsBrief";

export const dynamic = "force-dynamic";

export default async function ChatPage({
  searchParams,
}: {
  searchParams: Promise<{ playbook?: string | string[]; session?: string; fresh?: string }>;
}) {
  const params = await searchParams;
  const live = isLiveData();
  const enabled = live && !!process.env.ANTHROPIC_API_KEY?.trim();
  if (params.playbook !== undefined) {
    const draft = draftFor(params.playbook);
    return (
      <div className="max-w-3xl">
        <Link className="inline-flex items-center gap-2 mb-6 text-sm text-burgundy hover:underline" href="/admin/playbooks">
          <ArrowLeft size={16} /> Playbooks
        </Link>
        {draft ? (
          <PlaybookDraft key={draft.id} draft={draft} enabled={enabled} />
        ) : (
          <p>That playbook is unavailable. Choose another from the playbooks list.</p>
        )}
      </div>
    );
  }

  // The layout can render concurrently. Check staff access before requesting
  // any private records, including when the AI connection is disabled.
  if (live) {
    const actor = await getAdminActorFromCookies();
    if (!actor) redirect("/login?next=/admin/chat");
    if (actor.role !== "owner" && actor.role !== "staff") redirect("/?notice=admin-access-needed");
  }
  const [history, brief] = await Promise.all([
    live ? listSessions() : [],
    getOperationsBrief({ allowDemo: !live }),
  ]);
  const sessions = history.filter(session => session.channel === "console");
  const active = params.fresh === "1" ? undefined : params.session
    ? sessions.find((s) => s.id === params.session)
    : enabled ? sessions[0] : undefined;
  if (params.session && !active) {
    return (
      <p>This chat is unavailable. <Link href="/admin/chat" className="text-burgundy underline">Open Vela</Link></p>
    );
  }
  const initialMessages = active ? await listMessages(active.id) : [];

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex gap-3 items-center">
          <VelaAvatar size={52} alt="" />
          <div>
            <h1 className="font-heading text-4xl text-charcoal">Ask Vela</h1>
            <p className="text-sm text-warm-gray mt-1">
              {enabled ? "Check the queues here or ask a question in chat."
                : "Choose a question for an instant answer. No AI connection needed."}
            </p>
          </div>
        </div>
        <Link href="/admin/playbooks" className="inline-flex gap-2 items-center text-sm text-burgundy hover:underline py-2">
          <BookOpen size={16} aria-hidden /> Playbooks
        </Link>
      </header>
      {enabled || active ? (
        <details className="group">
          <summary className="cursor-pointer text-sm text-burgundy py-1 group-open:mb-3">
            Quick answers · Shipping, inventory and giving
          </summary>
          <OperationsPanel brief={brief} />
        </details>
      ) : (
        <OperationsPanel brief={brief} />
      )}
      {enabled || active ? (
        <AgentChat enabled={enabled} key={active?.id ?? "new"} activeId={active?.id ?? ""} sessions={sessions} initialMessages={initialMessages} />
      ) : sessions.length > 0 ? (
        <details>
          <summary className="text-burgundy cursor-pointer text-sm py-3">Previous conversations · Read-only</summary>
          <ul className="divide-y divide-border-light">
            {sessions.map(session => (
              <li key={session.id}>
                <Link href={`/admin/chat?session=${encodeURIComponent(session.id)}`} className="block py-2 text-sm text-burgundy hover:underline">
                  {session.title}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
