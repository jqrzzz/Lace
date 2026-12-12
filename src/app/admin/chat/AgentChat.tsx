"use client";

import { useEffect, useRef, useState } from "react";
import { composerLimit, transcriptMessage } from "./session-view";
import { useRouter } from "next/navigation";
import { startChatSession, startPlaybookSession } from "../playbooks/start";
import { useAdminActor } from "../AdminContext";
import Link from "next/link";
import { Send, Wrench, ShieldCheck, User } from "lucide-react";
import type { AgentMessage, AgentSession } from "@/lib/lace/types";
import { cn } from "@/lib/utils";
import { humanizeToolName } from "@/lib/format";
import { adminFetchJSON } from "@/lib/admin-fetch";
import VelaAvatar from "@/components/ui/VelaAvatar";

const SUGGESTED_PROMPTS = [
  "Give me a read-only operations review.",
  "Compare sales over the last two weeks.",
  "What should we reorder and why?",
  "Which SKUs are low or out of stock?",
  "Which orders need packing checks?",
  "How many gifted veils need a community?",
];

const sessionHref = (id: string) => `/admin/chat?session=${encodeURIComponent(id)}`;

// A playbook opens an unsent, editable composer. Nothing is written until
// the reviewer explicitly submits, even on refresh or link prefetch.
export function PlaybookDraft({ draft, enabled }: {
  draft: { id: string; name: string; prompt: string; operationsReview: boolean };
  enabled: boolean;
}) {
  const router = useRouter();
  const { refreshCounts } = useAdminActor();
  const [input, setInput] = useState(draft.prompt);
  const [copyStatus, setCopyStatus] = useState("");
  const [sending, setSending] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const [error, setError] = useState("");

  async function send() {
    const text = input.trim();
    if (!text || sending || !enabled) return;
    setSending(true);
    setError("");
    try {
      const id = sessionId || await startPlaybookSession(draft.id);
      if (!id) {
        setError("Chat is unavailable. Check your sign-in and Vela setup.");
        setSending(false);
        return;
      }
      setSessionId(id);
      await adminFetchJSON("/api/agent/turn", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sessionId: id, userText: text, playbookId: draft.id, operationsReview: draft.operationsReview }),
      });
      void refreshCounts();
      router.replace(sessionHref(id));
    } catch {
      setError("We couldn’t confirm the reply. Check your chat and approvals before trying again.");
      setSending(false);
    }
  }

  return (
    <form onSubmit={(event) => { event.preventDefault(); void send(); }}>
      <p className="text-xs uppercase tracking-[0.2em] text-gold-dark mb-2">Ask Vela · Draft</p>
      <h1 className="font-heading text-3xl text-charcoal mb-3">{draft.name}</h1>
      <label htmlFor="playbook-prompt" className="block text-sm text-warm-gray mb-4">
        Review the prompt and make any changes before sending it in a new chat.
        {draft.operationsReview && " This first request can only read the operations brief."}
      </label>
      <textarea
        id="playbook-prompt"
        aria-label="Playbook prompt"
        rows={12}
        maxLength={composerLimit}
        value={input}
        readOnly={sending}
        onChange={(e) => { setInput(e.target.value); setCopyStatus(""); }}
        className="w-full p-4 bg-paper border border-border rounded-xl text-base leading-relaxed text-ink focus:outline-burgundy"
      />
      {error && (
        <p role="alert" className="text-sm text-red-700 py-2">
          {error} {sessionId && <Link className="underline" href={sessionHref(sessionId)}>Check chat</Link>}
        </p>
      )}
      <div className="mt-3 flex items-center gap-4 flex-wrap">
        <button
          type="submit"
          disabled={!enabled || !input.trim() || sending}
          className="px-5 py-3 bg-burgundy text-white rounded-lg text-sm font-medium disabled:opacity-60 inline-flex items-center gap-2"
        >
          <Send size={16} /> {sending ? "Sending…" : "Send to Vela"}
        </button>
        <button type="button" disabled={!input.trim() || sending} className="text-sm text-burgundy hover:underline py-3"
          onClick={async () => {
            try { await navigator.clipboard.writeText(input); setCopyStatus("Prompt copied."); }
            catch { setCopyStatus("Clipboard blocked. Select the prompt to copy it manually."); }
          }}>Copy prompt</button>
        {copyStatus && <span role="status" className="text-sm text-warm-gray">{copyStatus}</span>}
        {!enabled && (
          <p className="text-sm text-warm-gray">
            Preview only. Connect the store and AI chat to send.{" "}
            <Link href="/admin/chat" className="text-burgundy underline">Use quick answers</Link>
          </p>
        )}
      </div>
    </form>
  );
}

export default function AgentChat({
  activeId,
  enabled,
  sessions,
  initialMessages,
  proposals,
  prefill,
}: {
  activeId: string;
  enabled: boolean;
  sessions: AgentSession[];
  initialMessages: AgentMessage[];
  proposals: Record<string, string>;
  prefill: string;
}) {
  const [messages, setMessages] = useState<AgentMessage[]>(initialMessages);
  const [input, setInput] = useState(prefill);
  const transcript = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [session, setSession] = useState(activeId);
  const { refreshCounts } = useAdminActor();
  const router = useRouter();

  useEffect(() => {
    if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight;
  }, [messages, sending]);

  async function send() {
    const text = input.trim();
    if (!enabled || !text || sending) return;
    setSending(true);
    setError("");
    try {
      const id = session || await startChatSession();
      if (!id) {
        setError("Chat is unavailable. Check your sign-in and Vela setup.");
        return;
      }
      setSession(id);
      const { data } = await adminFetchJSON<{ messages: AgentMessage[] }>(
        "/api/agent/turn",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ sessionId: id, userText: text }),
        }
      );
      setMessages(previous => [...previous, {
        id: `local-${previous.length}`,
        session_id: id,
        turn: (previous.at(-1)?.turn ?? 0) + 1,
        role: "user",
        content: text,
        created_at: new Date().toISOString(),
      }, ...data.messages.map(transcriptMessage)]);
      setInput("");
      void refreshCounts();
      if (!activeId) router.replace(sessionHref(id));
    } catch {
      setError("We couldn’t confirm a reply. Check the conversation before sending again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[220px_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] gap-4 lg:h-[calc(100dvh-255px)] min-h-[520px]">
      {/* Session list */}
      <aside className="bg-paper border border-border rounded-2xl p-3 overflow-y-auto max-h-36 lg:max-h-none min-w-0">
        <p className="text-[10px] uppercase tracking-[0.18em] text-warm-gray px-3 py-2">
          Recent sessions
        </p>
        <Link href={enabled ? "/admin/chat?fresh=1" : "/admin/chat"} className="block text-sm font-medium text-burgundy px-3 py-2 hover:underline">
          {enabled ? "New conversation" : "Back to quick answers"}
        </Link>
        {sessions.map((s) => (
          <Link
            key={s.id}
            href={sessionHref(s.id)}
            aria-current={s.id === activeId ? "page" : undefined}
            className={cn(
              "block w-full text-left px-3 py-3 rounded-xl transition-colors",
              s.id === activeId
                ? "bg-cream"
                : "hover:bg-cream/60"
            )}
          >
            <p className="text-sm font-medium text-charcoal truncate">
              {s.title}
            </p>
            <p className="text-xs text-warm-gray mt-0.5">
              {s.actor_label} · {s.channel}
            </p>
            {s.approvals_pending > 0 && (
              <span className="inline-flex items-center gap-1 mt-1.5 text-[10px] text-burgundy bg-burgundy/10 px-2 py-0.5 rounded-full">
                <ShieldCheck className="w-2.5 h-2.5" />
                {s.approvals_pending} pending
              </span>
            )}
          </Link>
        ))}
      </aside>

      {/* Chat panel */}
      <div className="bg-paper border border-border rounded-2xl flex flex-col overflow-hidden min-h-96 max-h-[80dvh] lg:max-h-none wrap-anywhere">
        {/* Transcript */}
        <div ref={transcript} role="log" aria-label="Conversation" aria-busy={sending}
          className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {messages.length === 0 ? (
            prefill ? (
              <div className="space-y-2 text-sm text-warm-gray">
                <h2 className="text-2xl text-ink">Review the draft</h2>
                <p>This text came from a link. Check the request and remove private details before sending it to Vela. Nothing has been sent.</p>
                {!enabled && <p>Connect the store and AI provider to send. You can still edit or copy this draft.</p>}
              </div>
            ) : enabled ? <EmptyState onPick={text => { setInput(text); composer.current?.focus(); }} /> : <p className="text-sm text-warm-gray">No messages to display.</p>
          ) : (
            messages.map((m) => <MessageBubble key={m.id} message={m} proposal={m.approval_id ? proposals[m.approval_id] : undefined} />)
          )}
          {sending && (
            <div className="flex items-center gap-2 text-sm text-warm-gray">
              <VelaAvatar size={24} pulse />
              Vela is thinking…
            </div>
          )}
        </div>

        {/* Composer */}
        {enabled || prefill ? <div className="border-t border-border-light p-3 bg-cream">
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <textarea
              ref={composer}
              rows={prefill ? 4 : 2}
              maxLength={composerLimit}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={event => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && enabled) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder="Ask Vela…"
              aria-label="Ask Vela"
              readOnly={sending}
              className="flex-1 min-w-0 px-3 py-2 border border-border rounded-xl text-base text-ink focus:outline-burgundy bg-paper"
            />
            <button
              type="submit"
              disabled={!enabled || !input.trim() || sending}
              className="self-end px-3 py-3 bg-burgundy text-white rounded-xl text-sm font-medium hover:bg-burgundy/90 transition-colors disabled:opacity-50 inline-flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
          {error ? (
            <p role="alert" className="text-xs text-red-700 mt-3">{error} {session && (
              <a href={sessionHref(session)} className="underline">Check chat</a>
            )}</p>
          ) : (
            <p className="text-xs text-warm-gray mt-2 leading-relaxed">
              {prefill ? "Editable draft · " : "Shift + Enter adds a line. "}
              <Link href="/admin/approvals" className="text-burgundy underline">Review proposals in Approvals</Link>
            </p>
          )}
        </div> : (
          <p className="p-4 bg-cream text-sm text-warm-gray">This conversation is read-only while AI chat is disconnected.</p>
        )}
      </div>
    </div>
  );
}

function EmptyState({ onPick }: { onPick: (p: string) => void }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-full text-center py-4">
      <VelaAvatar size={80} whole ring={false} className="mb-4" />
      <h3 className="font-heading text-xl text-charcoal mb-1">
        Hola, soy Vela. How can I help?
      </h3>
      <p className="text-sm text-warm-gray max-w-md mb-6">
        I can check your queues, compare sales and suggest restocks.
        Choose a prompt to edit before sending. Store changes need a review.
      </p>
      <div className="flex flex-wrap gap-2 justify-center max-w-md">
        {SUGGESTED_PROMPTS.map((p) => (
          <button
            key={p}
            onClick={() => onPick(p)}
            className="px-3 py-1.5 text-xs bg-white border border-border rounded-full text-warm-gray hover:text-charcoal hover:border-gold transition-colors"
          >
            {p}
          </button>
        ))}
      </div>
    </div>
  );
}

const sources: Record<string, [string, string][]> = {
  operations_brief: [["Shipping", "/admin/shipping"], ["Inventory", "/admin/inventory"], ["Giving", "/admin/mission"]],
  list_orders: [["Order list", "/admin/orders"]],
  get_order: [["Order record", "/admin/orders"]],
  list_customers: [["Customers", "/admin/customers"]],
  list_inbox: [["Inbox", "/admin/inbox"]],
  list_mission_recipients: [["Mission", "/admin/mission"]],
  briefing_today: [["Store overview", "/admin"]],
  sales_snapshot: [["Sales overview", "/admin"]],
  restock_plan: [["Restock planner", "/admin/replenishment"]],
};

function MessageBubble({ message, proposal }: { message: AgentMessage; proposal?: string }) {
  if (message.role === "user") {
    return (
      <div className="flex gap-3 justify-end">
        <div className="max-w-xl bg-burgundy text-white rounded-2xl rounded-tr-sm px-4 py-3">
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
        </div>
        <div className="w-8 h-8 rounded-full bg-charcoal text-white flex-shrink-0 flex items-center justify-center">
          <User className="w-4 h-4" />
        </div>
      </div>
    );
  }

  if (message.role === "assistant") {
    return (
      <div className="flex gap-3">
        <VelaAvatar size={32} />
        <div className="max-w-xl">
          <div className="bg-cream rounded-2xl rounded-tl-sm px-4 py-3">
            <p className="text-sm text-charcoal whitespace-pre-wrap">
              {message.content}
            </p>
          </div>
          {message.tool_name && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs bg-paper border border-border rounded-xl px-3 py-2">
              <Wrench className="w-3 h-3 text-gold" />
              <span className="text-charcoal">
                {humanizeToolName(message.tool_name)}
              </span>
              {message.approval_id && (
                <Link
                  href="/admin/approvals"
                  className="ml-1 text-burgundy hover:underline"
                >
                  {proposal ?? "Check proposal status"} →
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (message.role === "tool") {
    const links = message.tool_name && Object.hasOwn(sources, message.tool_name) ? sources[message.tool_name] : [];
    return (
      <div className="flex flex-wrap items-center gap-2 text-xs text-warm-gray">
        <Wrench size={14} aria-hidden /> {links.length ? "Check current records" : "Store lookup"}
        {links.map(([label, href]) => (
          <Link key={href} prefetch={false} href={href} className="text-burgundy underline underline-offset-2">{label}</Link>
        ))}
      </div>
    );
  }

  return <p className="text-xs text-warm-gray text-center py-1">{message.content}</p>;
}
