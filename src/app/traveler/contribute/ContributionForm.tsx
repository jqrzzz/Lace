"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { ArrowRight, Check, Copy, Mail } from "lucide-react";
import { contactMessage, limits, SUPPORT_EMAIL } from "@/app/api/contact/message";

const label = "block text-[11px] font-medium uppercase tracking-[0.14em] text-ink";
const field = "mt-2 w-full rounded-none border border-warm-gray/60! bg-paper px-3 py-2.5 text-base text-ink placeholder:text-warm-gray/85 focus:outline-2 focus:outline-burgundy focus:outline-offset-1";
const action = "inline-flex cursor-pointer items-center justify-center gap-3 bg-burgundy px-6 py-4 text-xs font-medium tracking-[0.12em] text-white uppercase transition-colors hover:bg-burgundy/90 disabled:cursor-wait disabled:opacity-60";

type Draft = { subject: string; body: string; local: boolean };

function EmailDraft({ draft, onEdit }: { draft: Draft; onEdit: () => void }) {
  const [copyStatus, setCopyStatus] = useState("");
  const url = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`;
  const text = `${draft.subject}\n\n${draft.body}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus("Draft copied.");
    } catch {
      setCopyStatus("Select the text above to copy it manually.");
    }
  }

  return (
    <div className="border-y border-border py-7">
      <h2 className="scroll-mt-32 text-3xl text-ink" tabIndex={-1} ref={focusOnMount}>
        Your email draft
      </h2>
      <p className="my-4 text-sm leading-6 text-warm-gray">
        {draft.local && "Nothing has been sent. "}Review your note and send it to{" "}
        <a className="text-burgundy underline underline-offset-4" href={`mailto:${SUPPORT_EMAIL}`}>
          {SUPPORT_EMAIL}
        </a>{" "}
        from your email app.
      </p>
      <textarea className={field} readOnly rows={10} value={text} aria-label="Email draft" />
      <div className="mt-5 flex flex-wrap items-center gap-5">
        <a className={action} href={url}>
          <Mail size={16} aria-hidden="true" /> Open email app
        </a>
        <button type="button" onClick={copy} className="flex cursor-pointer items-center gap-2 py-3 text-sm text-burgundy hover:underline">
          <Copy size={15} aria-hidden="true" /> Copy draft
        </button>
      </div>
      <p role="status" className="mt-2 text-sm text-warm-gray">{copyStatus}</p>
      <button type="button" onClick={onEdit} className="mt-4 cursor-pointer text-sm text-burgundy underline underline-offset-4">
        Edit my note
      </button>
    </div>
  );
}

function focusOnMount(node: HTMLElement | null) {
  node?.focus();
}

export default function ContributionForm({ canSend }: { canSend: boolean }) {
  const form = useRef<HTMLFormElement>(null);
  const [kind, setKind] = useState<"motif" | "story">("motif");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [status, setStatus] = useState<"ready" | "sending" | "sent">("ready");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status !== "ready") return;
    const data = new FormData(event.currentTarget);
    const input = {
      name: data.get("name"),
      email: data.get("email"),
      traveler: {
        kind,
        church: data.get("church"),
        city: data.get("city"),
        country: data.get("country"),
        note: data.get(kind),
        consent: data.has("consent"),
      },
    };
    const note = contactMessage(input);
    if (note.error !== undefined) {
      setError(note.error);
      return;
    }
    setError("");
    if (canSend) {
      setStatus("sending");
      try {
        const response = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const result = await response.json();
        if (response.ok && result.success) {
          setStatus("sent");
          return;
        }
        if (response.status === 400 || response.status === 429) {
          setError(result.error);
          setStatus("ready");
          return;
        }
      } catch {
        // Keep the form intact for editing or delivery by email.
      }
      setStatus("ready");
      setError("We couldn’t confirm receipt. You can send your note by email instead.");
    }
    setDraft({
      local: !canSend,
      subject: note.subject,
      body: `${note.message}\n\n${note.name}\n${note.email}`,
    });
  }

  function editNote() {
    setDraft(null);
    setError("");
    requestAnimationFrame(() => form.current?.querySelector<HTMLTextAreaElement>(`#${kind}`)?.focus());
  }

  if (status === "sent") {
    return (
      <div className="border-y border-border py-12 self-start">
        <Check size={28} className="mb-5 text-burgundy" aria-hidden="true" />
        <h2 className="scroll-mt-32 text-3xl text-ink" tabIndex={-1} ref={focusOnMount}>Thank you for your note</h2>
        <p className="my-6 leading-7 text-warm-gray">
          Your contribution is in our inbox for private review. We’ll email you
          for permission before sharing it or using it in a design.
        </p>
        <Link href="/traveler" className={action}>
          Back to the collection <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    );
  }

  const sending = status === "sending";
  return (
    <div className="min-w-0">
      <form ref={form} method="post" hidden={!!draft} onSubmit={submit} onChange={() => setError("")} aria-label="Traveler contribution">
        <fieldset disabled={sending} className="space-y-5">
          <legend className={label}>Your contribution</legend>
          <div className="mt-2 grid grid-cols-2">
            {(["motif", "story"] as const).map((option) => (
              <label key={option} className="cursor-pointer">
                <input
                  type="radio"
                  name="kind"
                  value={option}
                  checked={kind === option}
                  onChange={() => setKind(option)}
                  className="peer sr-only"
                />
                <span className="flex h-full items-center justify-center border border-border px-3 py-3 text-center text-sm text-warm-gray peer-checked:border-burgundy peer-checked:bg-blush/30 peer-checked:text-burgundy peer-checked:font-semibold peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-burgundy">
                  {option === "motif" ? "Suggest a church" : "Share a travel story"}
                </span>
              </label>
            ))}
          </div>
          <div>
            <label className={label} htmlFor="church">Church name</label>
            <input className={field} required id="church" name="church" maxLength={limits.church} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={label} htmlFor="city">City or town</label>
              <input className={field} required id="city" name="city" maxLength={limits.city} />
            </div>
            <div>
              <label className={label} htmlFor="country">Country</label>
              <input className={field} required id="country" name="country" maxLength={limits.country} />
            </div>
          </div>
          {(["motif", "story"] as const).map((option) => (
            <div key={option} hidden={option !== kind}>
              <label className={label} htmlFor={option}>
                {option === "motif" ? "What detail would you stitch?" : "Your travel story"}
              </label>
              <textarea
                className={field}
                required={option === kind}
                disabled={option !== kind}
                id={option}
                name={option}
                maxLength={limits.note}
                rows={4}
                aria-describedby="note-hint"
                placeholder={option === "motif"
                  ? "Describe one small motif and what connects it to this church."
                  : "Tell us about a moment you remember from your visit."}
              />
            </div>
          ))}
          <p id="note-hint" className="-mt-4 text-xs leading-5 text-warm-gray">
            Up to 1,200 characters. Leave out other people’s names and private details.
          </p>
          <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
            <div>
              <label className={label} htmlFor="name">Your name</label>
              <input className={field} required id="name" name="name" autoComplete="name" maxLength={limits.name} />
            </div>
            <div>
              <label className={label} htmlFor="email">Your email</label>
              <input className={field} required type="email" id="email" name="email" autoComplete="email" maxLength={limits.email} />
            </div>
          </div>
          <label className="flex items-start gap-3 text-sm leading-6 text-warm-gray">
            <input className="mt-1 size-4 shrink-0 accent-burgundy" type="checkbox" required name="consent" />
            These are my own words. Lace by La Luz may review my note privately and email me about it.
          </label>
          <button type="submit" className={action}>
            {sending ? "Sending…" : canSend ? "Send for review" : "Prepare email draft"}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
          <p className="text-xs leading-5 text-warm-gray">
            {!canSend && "You’ll review the draft here and send it from your email app. "}
            We’ll ask before publishing your note or using it in a design.{" "}
            <Link className="underline underline-offset-4" href="/privacy">Privacy policy</Link>
          </p>
        </fieldset>
      </form>
      {error && <p role="alert" className="my-3 text-sm text-burgundy">{error}</p>}
      {draft && <EmailDraft draft={draft} onEdit={editNote} />}
    </div>
  );
}
