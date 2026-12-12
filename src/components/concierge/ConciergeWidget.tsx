"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X, Send, MessageCircle } from "lucide-react";
import { looksLikeCredential } from "@/lib/agent/sensitive";
import { ApiClientError, fetchJSON } from "@/lib/client";
import { pickFollowups } from "@/lib/concierge-followups";
import VelaAvatar from "@/components/ui/VelaAvatar";

/**
 * Public-facing chat concierge — the shopper's Vela. Grounded in the
 * brand FAQ and policies; no order lookups, no personal data. Goal
 * is deflection: answer the quick questions a human would otherwise
 * have to type out, and hand off to a human for anything real.
 *
 * The widget is mounted globally in the storefront shell. It is
 * hidden on /admin, /cart, and /order/success where it would clash.
 */

interface Msg {
  role: "user" | "assistant";
  content: string;
  source?: "live" | "demo" | "notice";
}

const STARTERS = [
  "What is the Traveler Collection?",
  "Can I suggest a church?",
  "How big are the veils?",
  "How do I wash it?",
  "How fast is shipping?",
  "Tell me about the gifting",
];

export default function ConciergeWidget() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, sending]);

  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    if (looksLikeCredential(trimmed)) {
      setInput("");
      setMessages(m => [...m, { role: "assistant", source: "notice", content: "That looks like a private key. I cleared it from this chat. Please leave account details out of your question." }]);
      return;
    }
    const nextHistory: Msg[] = [
      ...messages,
      { role: "user", content: trimmed },
    ];
    setMessages(nextHistory);
    setInput("");
    setSending(true);
    try {
      const { data, mode } = await fetchJSON<{ reply: string }>(
        "/api/concierge/turn",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            history: nextHistory.slice(0, -1).filter(m => m.source !== "notice").slice(-8)
              .map(({ role, content }) => ({ role, content: content.slice(0, 2000) })),
            userText: trimmed,
          }),
        }
      );
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          source: mode,
          content:
            data.reply ??
            "I'm taking a quiet moment — could you try that again in a bit?",
        },
      ]);
    } catch (error) {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          source: "notice",
          content: error instanceof ApiClientError && error.status === 429
            ? "Please wait before asking another question. For personal help, visit /contact."
            : "I couldn’t answer that. Try again in a moment or visit /contact.",
        },
      ]);
    }
    setSending(false);
  }

  return (
    <>
      <button
        className="chat-trigger"
        onClick={() => dialog.current?.showModal()}
        aria-haspopup="dialog"
        aria-label="Chat with Vela"
        title="Chat with Vela"
      >
        <MessageCircle />
      </button>
      <dialog ref={dialog} aria-label="Chat with Vela"
        onClick={event => { if (event.currentTarget === event.target) dialog.current?.close(); }}
        className="studio-chat m-auto w-[390px] max-w-[calc(100vw-2rem)] text-ink bg-paper shadow-2xl backdrop:bg-black/40">
        <div className="h-[560px] max-h-[85dvh] flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-brand-deep text-white px-5 py-4 flex items-start gap-3">
            <VelaAvatar size={44} ring />
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-0.5 text-gold">
                <span className="text-[10px] uppercase tracking-[0.2em]">
                  Concierge · Vela
                </span>
              </div>
              <p className="text-sm leading-snug">
                Ask me about the veils, our mission or the Traveler Collection.
              </p>
            </div>
            <button aria-label="Close concierge chat" className="p-1" onClick={() => dialog.current?.close()}><X /></button>
          </div>

          {/* Transcript */}
          <div
            ref={scrollRef}
            role="log" aria-label="Chat messages" aria-busy={sending}
            className="flex-1 overflow-y-auto wrap-anywhere px-4 py-4 space-y-3 bg-cream/40"
          >
            {messages.length === 0 ? (
              <div className="space-y-2">
                <p className="text-xs text-warm-gray mb-2">
                  Choose a question or write your own.
                </p>
                {STARTERS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="block w-full text-left px-3 py-2 bg-white border border-border rounded-xl text-sm text-charcoal hover:border-gold transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            ) : (
              messages.map((m, i) =>
                m.role === "user" ? (
                  <div key={i} className="flex justify-end">
                    <div className="max-w-[85%] bg-burgundy text-white rounded-2xl rounded-tr-sm px-3.5 py-2.5 text-sm whitespace-pre-wrap">
                      {m.content}
                    </div>
                  </div>
                ) : (
                  <div key={i} className="flex justify-start items-end gap-2">
                    <VelaAvatar size={28} />
                    <div className="max-w-[80%] bg-white border border-border-light text-charcoal rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-sm whitespace-pre-wrap">
                      {m.source && m.source !== "notice" && <span className="block mb-1 text-[11px] font-medium text-burgundy">
                        {m.source === "demo" ? "From our FAQ" : "AI response"}
                      </span>}
                      {m.content.split(/(\/(?:traveler(?:\/(?:contribute|passport))?|contact|mission|shop|returns|journey|cart|centennial|story))\b/g).map((part, i) =>
                        i % 2 ? <Link className="underline underline-offset-4 text-burgundy" key={i} href={part} onClick={() => dialog.current?.close()}>{part}</Link> : part
                      )}
                    </div>
                  </div>
                )
              )
            )}
            {sending && (
              <div className="flex items-center gap-2 text-xs text-warm-gray">
                <VelaAvatar size={20} pulse ring={false} />
                Vela is typing…
              </div>
            )}

            {/* Contextual follow-ups after the assistant speaks. */}
            {!sending &&
              messages.length > 0 &&
              messages[messages.length - 1].source !== "notice" && messages[messages.length - 1].role === "assistant" &&
              (() => {
                const lastUser =
                  [...messages].reverse().find((m) => m.role === "user")
                    ?.content ?? "";
                const lastAssistant = messages[messages.length - 1].content;
                const chips = pickFollowups(lastUser, lastAssistant);
                return (
                  <div className="pt-1 flex flex-wrap gap-1.5">
                    {chips.map((c) => (
                      <button
                        key={c}
                        onClick={() => send(c)}
                        className="text-[11px] text-charcoal bg-white border border-border-light rounded-full px-2.5 py-1 hover:border-gold transition-colors"
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                );
              })()}
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="border-t border-border-light bg-white p-2 flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={2000}
              placeholder="Ask about veils, shipping, or the mission…"
              aria-label="Ask Vela a question"
              className="min-w-0 flex-1 px-3 py-2 text-base border border-border rounded-xl focus:outline-none focus:border-gold"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              aria-label="Send"
              className="w-10 h-10 bg-burgundy text-white rounded-xl flex items-center justify-center hover:bg-burgundy/90 disabled:opacity-50 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
          <div className="text-[11px] text-warm-gray text-center pb-2 px-3">
            <p>Chat may use AI. Leave out personal details.</p>
            <div className="flex gap-4 justify-center items-center underline underline-offset-2">
              <Link href="/contact" onClick={() => dialog.current?.close()}>Contact us</Link>
              <Link href="/privacy" onClick={() => dialog.current?.close()}>Privacy</Link>
              {messages.length > 0 && <button className="py-1 underline" disabled={sending}
                onClick={() => { setMessages([]); setInput(""); }}>Clear chat</button>}
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
