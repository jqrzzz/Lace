import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, BookOpen, Cable } from "lucide-react";
import VelaAvatar from "@/components/ui/VelaAvatar";
import { getAdminActorFromCookies } from "@/lib/admin-auth";
import { getConsoleModel } from "@/lib/agent/model-config";
import { marginInputs, workflow } from "@/lib/studio/insights";
import { getLaceDb } from "@/lib/db";
import { getOperationsBrief } from "@/lib/lace/operations-brief";
import { getRestockPlan, getRestockSnapshot } from "@/lib/lace/replenishment-data";
import { getSalesReport } from "@/lib/lace/overview";
import { isLiveData, listMessages, listSessions } from "@/lib/lace/queries";
import { draftFor } from "../playbooks/drafts";
import AgentChat, { PlaybookDraft } from "./AgentChat";
import OperationsPanel from "./OperationsBrief";
import { composerLimit, proposalLabel, transcriptMessage } from "./session-view";

export const dynamic = "force-dynamic";

async function proposalLabels(sessionId: string): Promise<Record<string, string>> {
  const db = getLaceDb();
  if (!db) return {};
  const { data, error } = await db.from("agent_approvals")
    .select("id,status,expires_at,executed_at,execution_result").eq("session_id", sessionId);
  if (error || !data) return {};
  const now = Date.now();
  return Object.fromEntries(data.map(row => [row.id, proposalLabel(row, now)]));
}

export default async function ChatPage({
  searchParams,
}: {
  searchParams: Promise<{ playbook?: string | string[]; session?: string; fresh?: string; quick?: string; prefill?: string | string[] }>;
}) {
  const params = await searchParams;
  const live = isLiveData();
  // The layout can render concurrently. Check staff access before requesting
  // private data, including when the model is disconnected.
  const actor = live ? await getAdminActorFromCookies() : null;
  if (live && !actor) redirect("/login?next=/admin/chat");
  if (live && actor?.role !== "owner" && actor?.role !== "staff") redirect("/?notice=admin-access-needed");
  const model = getConsoleModel();
  const enabled = live && model.ready;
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

  // Keep the private cost cards out of shared conversations and model tools.
  const owner = !live || (actor?.role === "owner" && actor.id !== "demo");
  const [history, brief, report, restock, sample, margins, stages] = await Promise.all([
    live ? listSessions() : [],
    getOperationsBrief({ allowDemo: !live }),
    getSalesReport().catch(() => null),
    live ? getRestockPlan().catch(() => null) : null,
    live ? null : getRestockSnapshot({ allowDemo: true }).catch(() => null),
    owner ? marginInputs(!live).catch(() => null) : null,
    owner ? workflow(!live).catch(() => null) : null,
  ]);
  if (brief.demo === live) throw new Error("Could not verify the source of the studio records.");
  const sessions = history.filter(session => session.channel === "console");
  // URL drafts always start a new conversation. Never append to an existing
  // session solely because an inbox link was followed.
  const prefill = typeof params.prefill === "string" && params.prefill.length <= composerLimit
    ? params.prefill.trim() : "";
  const active = params.fresh === "1" || prefill ? undefined : params.session
    ? sessions.find((s) => s.id === params.session)
    : enabled ? sessions[0] : undefined;
  if ((params.session && !active) || (params.prefill !== undefined && !prefill)) {
    return (
      <p>This chat or draft is unavailable. <Link href="/admin/chat" className="text-burgundy underline">Open Vela</Link></p>
    );
  }
  const [initialMessages, proposals] = active ? await Promise.all([
    listMessages(active.id), proposalLabels(active.id).catch(() => ({})),
  ]) : [[], {}];
  const showChat = Boolean(enabled || active || prefill);
  const salesFirst = params.quick === "sales";
  const reviewFirst = owner && params.quick === "review";
  const quick = <OperationsPanel key={reviewFirst ? "review" : salesFirst ? "sales" : "shipping"}
    reviewFirst={reviewFirst} review={owner ? { margins, stages } : undefined} brief={brief} sales={report}
    salesFirst={salesFirst} restock={restock?.demo === false ? restock : null} sample={sample?.demo ? sample : null} />;

  return (
    <div className="mx-auto max-w-6xl space-y-5 wrap-anywhere text-ink">
      <header className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex gap-3 items-center">
          <VelaAvatar size={52} alt="" />
          <div>
            <h1 className="font-heading text-4xl text-charcoal">Ask Vela</h1>
            <p className="text-sm text-warm-gray mt-1">
              {enabled ? <>AI chat · {model.provider === "openai" ? "OpenAI" : "Anthropic"} · {model.model}</>
                : "Quick answers work here without an AI connection."}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-4 items-center text-sm text-burgundy">
          {(!live || actor?.role === "owner") && (
            <Link href="/admin/connections" className="inline-flex gap-2 items-center hover:underline py-2">
              <Cable size={16} aria-hidden /> Connections
            </Link>
          )}
          <Link href="/admin/playbooks" className="inline-flex gap-2 items-center hover:underline py-2">
            <BookOpen size={16} aria-hidden /> Playbooks
          </Link>
        </div>
      </header>
      {showChat ? (
        <details className="group" open={salesFirst || reviewFirst}>
          <summary className="cursor-pointer text-sm text-burgundy py-1 group-open:mb-3">
            Quick answers · Shipping, inventory, giving and sales{owner && ", plus private projections"}
          </summary>
          {quick}
        </details>
      ) : quick}
      {showChat ? (
        <AgentChat enabled={enabled} key={active?.id ?? prefill} activeId={active?.id ?? ""} sessions={sessions}
          initialMessages={initialMessages.map(transcriptMessage)} proposals={proposals} prefill={prefill} />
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
