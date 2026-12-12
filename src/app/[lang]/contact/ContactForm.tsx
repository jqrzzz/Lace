"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import { contactErrorEs } from "./errorMessage";
import { CHURCH_REQUEST, contactMessage, limits, SUPPORT_EMAIL } from "@/app/api/contact/message";
import styles from "../faq/Care.module.css";
import formStyles from "./ContactForm.module.css";

// Keep subject values stable for the support inbox in both languages.
const subjects = {
  product: { en: "Product Question", es: "Consulta sobre un velo" },
  order: { en: "Order Support", es: "Ayuda con un pedido" },
  church: { en: CHURCH_REQUEST, es: "Solicitud de velos para una iglesia" },
  mission: { en: "Mission / Donations", es: "Misión y donaciones" },
  wholesale: { en: "Wholesale Inquiry", es: "Ventas al mayoreo" },
  press: { en: "Press / Media", es: "Prensa y medios" },
  other: { en: "Other", es: "Otro asunto" },
};

type Draft = { subject: string; body: string };

// A shopper's browser may use a different language from the storefront.
function translateInvalidField(event: FormEvent<HTMLFormElement>) {
  const field = event.target;
  if (field instanceof HTMLInputElement) {
    const messages: Record<string, string> = {
      email: "Escribe una dirección de correo válida.", name: "Escribe tu nombre.",
      quantity: "Escribe un número entero de velos mayor que cero.",
      consent: "Confirma que podemos revisar la solicitud en privado.",
    };
    field.setCustomValidity(messages[field.name] ?? "Completa este campo.");
  } else if (field instanceof HTMLTextAreaElement) {
    field.setCustomValidity("Escribe un mensaje.");
  }
}

function focusHeading(node: HTMLHeadingElement | null) {
  node?.focus();
}

function EmailDraft({ draft, edit }: { draft: Draft; edit: () => void }) {
  const es = useLocale() === "es";
  const [notice, setNotice] = useState("");
  const text = draft.subject + "\n\n" + draft.body;
  const href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(draft.subject)}&body=${encodeURIComponent(draft.body)}`;
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setNotice(es ? "Borrador copiado." : "Draft copied.");
    } catch {
      setNotice(es ? "Selecciona el texto y cópialo manualmente." : "Select the text above and copy it manually.");
    }
  }

  return (
    <section className={styles.section}>
      <h2 ref={focusHeading} tabIndex={-1}>{es ? "Borrador de tu correo" : "Your email draft"}</h2>
      <p>
        {es
          ? "Todavía no se ha enviado nada. Revisa tu mensaje y mándalo por correo a"
          : "Nothing has been sent. Review your message and email it to"}{" "}
        <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
      </p>
      <textarea className={formStyles.field} aria-label={es ? "Borrador del correo" : "Email draft"} value={text} rows={9} readOnly />
      <div className={formStyles.actions}>
        {href.length < 2000 && <a className={styles.action} href={href}>{es ? "Abrir mi correo" : "Open email app"}</a>}
        <button className={styles.textButton} type="button" onClick={copy}>{es ? "Copiar borrador" : "Copy draft"}</button>
        <button className={styles.textButton} type="button" onClick={edit}>{es ? "Editar mensaje" : "Edit message"}</button>
      </div>
      <p role="status">{notice}</p>
    </section>
  );
}

export default function ContactForm({ topic, canSend: regularReady, inboxReady }: {
  topic: keyof typeof subjects; canSend: boolean; inboxReady: boolean;
}) {
  const [selected, setSelected] = useState<string>(subjects[topic].en);
  const church = selected === CHURCH_REQUEST;
  const canSend = church ? inboxReady : regularReady;
  const lang = useLocale();
  const es = lang === "es";
  const form = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<"ready" | "sending" | "sent">("ready");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status !== "ready") return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const input = church ? {
      name: fields.name, email: fields.email,
      churchRequest: { church: fields.church, city: fields.city, country: fields.country,
        quantity: Number(fields.quantity), consent: fields.consent === "on" },
    } : fields;
    const contact = contactMessage(input);
    if (contact.error !== undefined) {
      setError(es ? contactErrorEs(contact.error) : contact.error);
      return;
    }

    setError("");
    if (!canSend) {
      const body = es && contact.churchRequest ? [
        contact.churchRequest.church,
        contact.churchRequest.city + ", " + contact.churchRequest.country,
        "Velos solicitados · " + contact.churchRequest.quantity, "",
        "Solo para revisión privada y seguimiento. Sin permiso para publicación ni publicidad. La entrega no está garantizada.",
      ].join("\n") : contact.message;
      setDraft({
        subject: Object.values(subjects).find(item => item.en === contact.subject)?.[lang] ?? contact.subject,
        body: `${body}\n\n${contact.name}\n${contact.email}`,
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
      setError(es ? contactErrorEs(result.error, response.status) : result.error ?? "Please try sending your message again.");
    } catch {
      setError(church ? (es ? "No pudimos confirmar la recepción. Inténtalo más tarde." : "We couldn’t confirm receipt. Please try again later.") : es ? contactErrorEs() : `We couldn’t confirm receipt. Please email ${SUPPORT_EMAIL} directly.`);
    }
    setStatus("ready");
  }

  function edit() {
    setDraft(null);
    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>(church ? "input[name=church]" : "textarea")?.focus());
  }

  if (status === "sent") {
    return (
      <section className={styles.section}>
        <h2 ref={focusHeading} tabIndex={-1}>{es ? "Mensaje enviado" : "Message sent"}</h2>
        {church ? <p>{es ? "Recibimos tu solicitud para revisión privada. La entrega no está garantizada." :
          "We received your request for private review. Delivery is not guaranteed."}</p> :
        <p>{es ? "Gracias por escribirnos. Te responderemos por correo." : "Thank you for writing to us. We’ll reply by email."}</p>}
        <button className={styles.textButton} type="button" onClick={() => setStatus("ready")}>
          {es ? "Enviar otro mensaje" : "Send another message"}
        </button>
      </section>
    );
  }

  const sending = status === "sending";
  const action = canSend
    ? church ? (es ? "Enviar solicitud" : "Send request") : (es ? "Enviar mensaje" : "Send message")
    : (es ? "Preparar borrador" : "Prepare email draft");
  return (
    <div>
      {draft && <EmailDraft draft={draft} edit={edit} />}
      <form
        aria-label={es ? "Contacta al taller" : "Contact the studio"}
        method="post" ref={form} hidden={!!draft}
        onInvalid={es ? translateInvalidField : undefined}
        onChange={({ target }) => {
          if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
            target.setCustomValidity("");
          }
          setError("");
        }}
        onSubmit={submit}
      >
        <fieldset disabled={sending} className={formStyles.fields}>
          <legend className={styles.eyebrow}>{es ? "Tu mensaje" : "Your message"}</legend>
          <div className={formStyles.sender}>
            <label>
              {es ? "Nombre" : "Name"}
              <input name="name" autoComplete="name" maxLength={limits.name} className={formStyles.field} required />
            </label>
            <label>
              {es ? "Correo electrónico" : "Email"}
              <input type="email" name="email" autoComplete="email" maxLength={limits.email} className={formStyles.field} required />
            </label>
          </div>
          <label>
            {es ? "Asunto" : "Subject"}
            <select name="subject" className={formStyles.field} value={selected} onChange={event => setSelected(event.target.value)}>
              {Object.values(subjects).map(subject => (
                <option key={subject.en} value={subject.en}>{subject[lang]}</option>
              ))}
            </select>
          </label>
          {church ? (
            <>
              <p className={formStyles.hint}>{es
                ? "Omite los nombres de quienes recibirán los velos y las direcciones. La entrega depende de la disponibilidad."
                : "Leave out recipient names and street addresses. Delivery depends on availability."}</p>
              <label>
                {es ? "Nombre de la iglesia" : "Church name"}
                <input name="church" autoComplete="off" maxLength={limits.church} className={formStyles.field} required />
              </label>
              <div className={formStyles.sender}>
                <label>{es ? "Ciudad" : "City"}
                  <input name="city" autoComplete="off" maxLength={limits.city} className={formStyles.field} required />
                </label>
                <label>{es ? "País" : "Country"}
                  <input name="country" autoComplete="off" maxLength={limits.country} className={formStyles.field} required />
                </label>
              </div>
              <label>{es ? "Cantidad de velos solicitados" : "Number of veils requested"}
                <input type="number" name="quantity" min="1" step="1" inputMode="numeric" className={formStyles.field} required />
              </label>
              <label className={formStyles.consent}>
                <input type="checkbox" name="consent" required />
                <span>{es
                  ? "Autorizo la revisión privada de esta solicitud y el seguimiento por correo. Mis datos no se publicarán ni se usarán para publicidad."
                  : "I agree to private review and email follow-up about this request. My details won’t be published or used for marketing."}</span>
              </label>
            </>
          ) : <label>
            {es ? "Mensaje" : "Message"}
            <textarea name="message" className={formStyles.field} rows={6} maxLength={limits.message} required />
          </label>}
          <div>
            <p className={formStyles.hint}>
              {canSend ? (
                <>
                  {es ? "No incluyas datos de pago." : "Please leave out payment details."}{" "}
                  <Link href="/privacy">{es ? "Política de privacidad" : "Privacy policy"}</Link>
                </>
              ) : es
                ? "Este formulario prepara un borrador en tu dispositivo. Tú lo enviarás desde tu correo."
                : "This form prepares a draft on your device. You’ll send it from your email app."}
            </p>
            {error && <p role="alert" className={formStyles.error}>{error}</p>}
            <button type="submit" className={styles.action}>
              {sending ? (es ? "Enviando…" : "Sending…") : action}
            </button>
          </div>
        </fieldset>
      </form>
    </div>
  );
}
