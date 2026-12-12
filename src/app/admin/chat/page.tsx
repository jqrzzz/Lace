import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { isLiveData, listMessages, listSessions } from "@/lib/lace/queries";
import { draftFor } from "../playbooks/drafts";
import AgentChat, { PlaybookDraft } from "./AgentChat";

export const dynamic = "force-dynamic";

export default async function ChatPage({
  searchParams,
}: {
  searchParams: Promise<{ playbook?: string | string[]; session?: string; fresh?: string }>;
}) {
  const params = await searchParams;
  if (params.playbook !== undefined) {
    const draft = draftFor(params.playbook);
    return (
      <div className="max-w-3xl">
        <Link className="inline-flex items-center gap-2 mb-6 text-sm text-burgundy hover:underline" href="/admin/playbooks">
          <ArrowLeft size={16} /> Playbooks
        </Link>
        {draft ? (
          <PlaybookDraft
            key={draft.id}
            draft={draft}
            enabled={isLiveData() && !!process.env.ANTHROPIC_API_KEY}
          />
        ) : (
          <p>That playbook is unavailable. Choose another from the playbooks list.</p>
        )}
      </div>
    );
  }

  const sessions = await listSessions();
  const active = params.fresh === "1" ? undefined : params.session
    ? sessions.find((s) => s.id === params.session)
    : sessions[0];
  if (params.session && !active) {
    return (
      <p>This chat is unavailable. <Link href="/admin/chat" className="text-burgundy underline">Open recent sessions</Link></p>
    );
  }
  const initialMessages = active ? await listMessages(active.id) : [];

  return (
    <div className="h-full">
      <div className="mb-6">
        <h1 className="font-heading text-3xl text-charcoal mb-1">
          Agent Chat
        </h1>
        <p className="text-sm text-warm-gray">
          Ask Vela about a customer or order, or ask her to draft a reply.
          You can review proposed changes in Approvals.
        </p>
      </div>

      <AgentChat enabled={isLiveData() && !!process.env.ANTHROPIC_API_KEY?.trim()} key={active?.id ?? "new"} activeId={active?.id ?? ""} sessions={sessions} initialMessages={initialMessages} />
    </div>
  );
}
