"use client";

import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import { useRef, useState, type FormEvent } from "react";
import { limits, SUPPORT_EMAIL } from "@/app/api/contact/message";
import { contactErrorEs } from "@/app/[lang]/contact/errorMessage";
import { contributionInput, prepareDraft, type ContributionKind } from "./draft";

const label = "block text-[11px] font-medium uppercase tracking-[0.14em] text-ink";
const field = "mt-2 w-full rounded-none border border-warm-gray/60! bg-paper px-3 py-2.5 text-base text-ink placeholder:text-warm-gray/85 focus:outline-2 focus:outline-burgundy focus:outline-offset-1";
const action = "inline-flex cursor-pointer items-center justify-center gap-3 bg-burgundy px-6 py-4 text-xs font-medium tracking-[0.12em] text-white uppercase transition-colors hover:bg-burgundy/90 disabled:cursor-wait disabled:opacity-60";

type Draft = { subject: string; body: string; local: boolean };

function EmailDraft({ draft, onEdit }: { draft: Draft; onEdit: () => void }) {
  const es = useLocale() === "es";
  const [copyStatus, setCopyStatus] = useState("");
  const url = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`;
  const text = `${draft.subject}\n\n${draft.body}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus(es ? "Borrador copiado." : "Draft copied.");
    } catch {
      setCopyStatus(es ? "Selecciona el texto de arriba para copiarlo." : "Select the text above to copy it manually.");
    }
  }

  return (
    <div className="border-y border-border py-7">
      <h2 className="scroll-mt-32 text-3xl text-ink" tabIndex={-1} ref={focusOnMount}>
        {es ? "Borrador de tu correo" : "Your email draft"}
      </h2>
      <p className="my-4 text-sm leading-6 text-warm-gray">
        {draft.local && (es ? "Aún no se ha enviado nada. " : "Nothing has been sent. ")}
        {es ? "Revisa tu mensaje y envíalo a " : "Review your note and send it to "}
        <a className="text-burgundy underline underline-offset-4" href={`mailto:${SUPPORT_EMAIL}`}>
          {SUPPORT_EMAIL}
        </a>{" "}
        {es ? "desde tu aplicación de correo." : "from your email app."}
      </p>
      <textarea className={field} readOnly rows={10} value={text} aria-label={es ? "Borrador del correo" : "Email draft"} />
      <div className="mt-5 flex flex-wrap items-center gap-5">
        <a className={action} href={url}>{es ? "Abrir mi correo" : "Open email app"}</a>
        <button type="button" onClick={copy} className="flex cursor-pointer items-center gap-2 py-3 text-sm text-burgundy hover:underline">
          {es ? "Copiar borrador" : "Copy draft"}
        </button>
      </div>
      <p role="status" className="mt-2 text-sm text-warm-gray">{copyStatus}</p>
      <button type="button" onClick={onEdit} className="mt-4 cursor-pointer text-sm text-burgundy underline underline-offset-4">
        {es ? "Editar mi mensaje" : "Edit my note"}
      </button>
    </div>
  );
}

function focusOnMount(node: HTMLElement | null) {
  node?.focus();
}

export default function ContributionForm({ canSend, initial }: {
  canSend: boolean;
  initial?: { church: string; city: string; country: string; motif: string };
}) {
  const lang = useLocale();
  const es = lang === "es";
  const form = useRef<HTMLFormElement>(null);
  const [kind, setKind] = useState<ContributionKind>("motif");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [status, setStatus] = useState<"ready" | "sending" | "sent">("ready");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status !== "ready") return;
    // Keep the validation language aligned with the page, even if the browser
    // is set to another language. Only focus the field that needs attention.
    const invalid = event.currentTarget.querySelector<HTMLInputElement | HTMLTextAreaElement>("input:invalid, textarea:invalid");
    if (invalid) {
      const message = invalid.name === "consent"
        ? es ? "Confirma que podemos revisar tu propuesta en privado." : "Please confirm that we may review your submission privately."
        : invalid.name === "email"
          ? es ? "Escribe una dirección de correo válida." : "Please share a valid email address."
          : es ? "Completa este campo." : "Please fill in this field.";
      invalid.setCustomValidity(message);
      invalid.reportValidity();
      invalid.setCustomValidity("");
      return;
    }
    const input = contributionInput(new FormData(event.currentTarget), kind);
    const note = prepareDraft(input, lang);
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
          setError(es ? contactErrorEs(result.error, response.status) : result.error);
          setStatus("ready");
          return;
        }
      } catch {
        // Keep the form intact for editing or delivery by email.
      }
      setStatus("ready");
      setError(es
        ? "No pudimos confirmar la recepción de tu mensaje. Puedes enviarlo por correo."
        : "We couldn’t confirm receipt. You can send your note by email instead.");
    }
    setDraft({ local: !canSend, subject: note.subject, body: note.body });
  }

  function editNote() {
    setDraft(null);
    setError("");
    requestAnimationFrame(() => form.current?.querySelector<HTMLTextAreaElement>(`#${kind}`)?.focus());
  }

  if (status === "sent") {
    return (
      <div className="border-y border-border py-12 self-start">
        <h2 className="scroll-mt-32 text-3xl text-ink" tabIndex={-1} ref={focusOnMount}>
          {es ? "Gracias por tu mensaje" : "Thank you for your note"}
        </h2>
        <p className="my-6 leading-7 text-warm-gray">
          {es
            ? "Recibimos tu mensaje y lo revisaremos en privado. Te pediremos permiso por correo antes de compartirlo o usarlo en un diseño."
            : "Your contribution is in our inbox for private review. We’ll email you for permission before sharing it or using it in a design."}
        </p>
        <Link href="/traveler" className={action}>
          {es ? "Volver a la colección" : "Back to the collection"}
        </Link>
      </div>
    );
  }

  const sending = status === "sending";
  return (
    <div className="min-w-0">
      <form ref={form} method="post" hidden={!!draft} noValidate onSubmit={submit} onChange={() => setError("")}
        aria-label={es ? "Aportación a la Colección Viajera" : "Traveler contribution"}>
        <fieldset disabled={sending} className="space-y-5">
          <legend className={label}>{es ? "Tu aportación" : "Your contribution"}</legend>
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
                  {option === "motif"
                    ? es ? "Sugerir una iglesia" : "Suggest a church"
                    : es ? "Compartir una historia" : "Share a travel story"}
                </span>
              </label>
            ))}
          </div>
          <div>
            <label className={label} htmlFor="church">{es ? "Nombre de la iglesia" : "Church name"}</label>
            <input className={field} required id="church" name="church" defaultValue={initial?.church} maxLength={limits.church} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={label} htmlFor="city">{es ? "Ciudad o localidad" : "City or town"}</label>
              <input className={field} required id="city" name="city" defaultValue={initial?.city} maxLength={limits.city} />
            </div>
            <div>
              <label className={label} htmlFor="country">{es ? "País" : "Country"}</label>
              <input className={field} required id="country" name="country" defaultValue={initial?.country} maxLength={limits.country} />
            </div>
          </div>
          {(["motif", "story"] as const).map((option) => (
            <div key={option} hidden={option !== kind}>
              <label className={label} htmlFor={option}>
                {option === "motif"
                  ? es ? "¿Qué detalle bordarías?" : "What detail would you stitch?"
                  : es ? "Tu historia de viaje" : "Your travel story"}
              </label>
              <textarea
                className={field}
                required={option === kind}
                disabled={option !== kind}
                id={option}
                name={option}
                defaultValue={option === "motif" ? initial?.motif : undefined}
                maxLength={limits.note}
                rows={4}
                aria-describedby="note-hint"
                placeholder={option === "motif"
                  ? es ? "Describe un detalle y cuéntanos qué relación tiene con esta iglesia." : "Describe one small motif and what connects it to this church."
                  : es ? "Cuéntanos qué momento de tu visita recuerdas mejor." : "Tell us about a moment you remember from your visit."}
              />
            </div>
          ))}
          <p id="note-hint" className="-mt-4 text-xs leading-5 text-warm-gray">
            {es
              ? "Máximo 1,200 caracteres. Omite nombres y datos personales de otras personas."
              : "Up to 1,200 characters. Leave out other people’s names and private details."}
          </p>
          <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
            <div>
              <label className={label} htmlFor="name">{es ? "Tu nombre" : "Your name"}</label>
              <input className={field} required id="name" name="name" autoComplete="name" maxLength={limits.name} />
            </div>
            <div>
              <label className={label} htmlFor="email">{es ? "Tu correo electrónico" : "Your email"}</label>
              <input className={field} required type="email" id="email" name="email" autoComplete="email" maxLength={limits.email} />
            </div>
          </div>
          <label className="flex items-start gap-3 text-sm leading-6 text-warm-gray">
            <input className="mt-1 size-4 shrink-0 accent-burgundy" type="checkbox" required name="consent" />
            {es
              ? "Estas son mis propias palabras. Autorizo a Lace by La Luz a revisar mi mensaje en privado y escribirme por correo al respecto."
              : "These are my own words. Lace by La Luz may review my note privately and email me about it."}
          </label>
          <button type="submit" className={action}>
            {es
              ? sending ? "Enviando…" : canSend ? "Enviar para revisión" : "Preparar borrador"
              : sending ? "Sending…" : canSend ? "Send for review" : "Prepare email draft"}
          </button>
          <p className="text-xs leading-5 text-warm-gray">
            {!canSend && (es
              ? "Aquí podrás revisar el borrador y enviarlo desde tu aplicación de correo. "
              : "You’ll review the draft here and send it from your email app. ")}
            {es
              ? "Te pediremos permiso antes de publicar tu mensaje o usarlo en un diseño. "
              : "We’ll ask before publishing your note or using it in a design. "}
            <Link className="underline underline-offset-4" href="/privacy">{es ? "Aviso de privacidad" : "Privacy policy"}</Link>
          </p>
        </fieldset>
      </form>
      {error && <p role="alert" className="my-3 text-sm text-burgundy">{error}</p>}
      {draft && <EmailDraft draft={draft} onEdit={editNote} />}
    </div>
  );
}
