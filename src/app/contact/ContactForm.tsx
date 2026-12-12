"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { contactMessage, limits, SUPPORT_EMAIL } from "@/app/api/contact/message";
import styles from "../faq/Care.module.css";
import formStyles from "./ContactForm.module.css";

const subjects = {
  product: "Product Question",
  order: "Order Support",
  mission: "Mission / Donations",
  wholesale: "Wholesale Inquiry",
  press: "Press / Media",
  other: "Other",
};

type Draft = { subject: string; body: string };

function focusHeading(node: HTMLHeadingElement | null) {
  node?.focus();
}

function EmailDraft({ draft, edit }: { draft: Draft; edit: () => void }) {
  const [notice, setNotice] = useState("");
  const text = draft.subject + "\n\n" + draft.body;
  const href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`;
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setNotice("Draft copied.");
    } catch {
      setNotice("Select the text above and copy it manually.");
    }
  }

  return (
    <section className={styles.section}>
      <h2 ref={focusHeading} tabIndex={-1}>Your email draft</h2>
      <p>
        Nothing has been sent. Review your message and email it to{" "}
        <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
      </p>
      <textarea className={formStyles.field} aria-label="Email draft" value={text} rows={9} readOnly />
      <div className={formStyles.actions}>
        {href.length < 2000 && <a className={styles.action} href={href}>Open email app</a>}
        <button className={styles.textButton} type="button" onClick={copy}>Copy draft</button>
        <button className={styles.textButton} type="button" onClick={edit}>Edit message</button>
      </div>
      <p role="status">{notice}</p>
    </section>
  );
}

export default function ContactForm({ topic, canSend }: { topic: keyof typeof subjects; canSend: boolean }) {
  const form = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<"ready" | "sending" | "sent">("ready");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status !== "ready") return;
    const input = Object.fromEntries(new FormData(event.currentTarget));
    const contact = contactMessage(input);
    if (contact.error !== undefined) {
      setError(contact.error);
      return;
    }

    setError("");
    if (!canSend) {
      setDraft({
        subject: contact.subject,
        body: `${contact.message}\n\n${contact.name}\n${contact.email}`,
      });
      return;
    }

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
      setError(result.error ?? "Please try sending your message again.");
    } catch {
      setError(`We couldn’t confirm receipt. Please email ${SUPPORT_EMAIL} directly.`);
    }
    setStatus("ready");
  }

  function edit() {
    setDraft(null);
    requestAnimationFrame(() => form.current?.querySelector("textarea")?.focus());
  }

  if (status === "sent") {
    return (
      <section className={styles.section}>
        <h2 ref={focusHeading} tabIndex={-1}>Message sent</h2>
        <p>Thank you for writing to us. We’ll reply by email.</p>
        <button className={styles.textButton} type="button" onClick={() => setStatus("ready")}>
          Send another message
        </button>
      </section>
    );
  }

  const sending = status === "sending";
  return (
    <div>
      {draft && <EmailDraft draft={draft} edit={edit} />}
      <form aria-label="Contact the studio" method="post" ref={form} hidden={!!draft} onSubmit={submit} onChange={() => setError("")}>
        <fieldset disabled={sending} className={formStyles.fields}>
          <legend className={styles.eyebrow}>Your message</legend>
          <div className={formStyles.sender}>
            <label>
              Name
              <input name="name" autoComplete="name" maxLength={limits.name} className={formStyles.field} required />
            </label>
            <label>
              Email
              <input type="email" name="email" autoComplete="email" maxLength={limits.email} className={formStyles.field} required />
            </label>
          </div>
          <label>
            Subject
            <select name="subject" className={formStyles.field} defaultValue={subjects[topic]}>
              {Object.values(subjects).map(subject => <option key={subject}>{subject}</option>)}
            </select>
          </label>
          <label>
            Message
            <textarea name="message" className={formStyles.field} rows={6} maxLength={limits.message} required />
          </label>
          <div>
            <p className={formStyles.hint}>
              {canSend
                ? <>Please leave out payment details. <Link href="/privacy">Privacy policy</Link></>
                : "This form prepares a draft on your device. You’ll send it from your email app."}
            </p>
            {error && <p role="alert" className={formStyles.error}>{error}</p>}
            <button type="submit" className={styles.action}>
              {sending ? "Sending…" : canSend ? "Send message" : "Prepare email draft"}
            </button>
          </div>
        </fieldset>
      </form>
    </div>
  );
}
