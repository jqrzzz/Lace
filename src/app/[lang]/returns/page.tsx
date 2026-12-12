import { SUPPORT_EMAIL } from "@/app/api/contact/message";
import Link from "@/components/StoreLink";
import { getLocale, type LocaleParams } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import styles from "../faq/Care.module.css";

type Props = { params: LocaleParams };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return pageMetadata(
    "/returns",
    es ? "Cambios de color y devoluciones de velos" : "Veil returns and color exchanges",
    es
      ? "Conoce los requisitos para devolver un velo por un problema de calidad o cambiarlo de color. Escríbenos dentro de los 14 días siguientes a la entrega."
      : "Contact Lace by La Luz within 14 days of delivery for a quality return or color exchange. Learn which veils qualify and how to request a refund.",
    undefined, lang,
  );
}

export default async function ReturnsPage({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  const subject = es ? "Cambio o devolución de un velo" : "Veil return or exchange";

  return (
    <div className={styles.spread}>
      <header>
        <p className={styles.eyebrow}>{es ? "Atención al cliente" : "Customer care"}</p>
        <h1>{es ? <>Cambios y <em>devoluciones</em></> : <>Returns &amp; <em>exchanges</em></>}</h1>
        <p className={styles.lead}>
          {es
            ? <>Si encuentras un defecto en el encaje o prefieres otro color, escríbenos dentro de los <strong>14 días siguientes a la entrega</strong>.</>
            : <>If you spot a flaw in the lace or need a different color, email us within <strong>14 days of delivery</strong>.</>}
        </p>
        <div className={styles.note}>
          <p className={styles.eyebrow}>{es ? "Inicia tu solicitud" : "Start a request"}</p>
          <p>
            <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`}>{SUPPORT_EMAIL}</a>
          </p>
          <p>{es
            ? "Incluye tu número de pedido y el motivo de tu solicitud. Si hay un problema de calidad, adjunta una foto donde se vea el detalle."
            : "Include your order number and the reason for your request. For a quality issue, attach a photo of the problem."}
          </p>
          <p>{es
            ? "En 1 o 2 días hábiles te responderemos con los pasos a seguir."
            : "We’ll reply with instructions within 1–2 business days."}
          </p>
        </div>
      </header>
      <div>
        <section className={styles.section}>
          <h2>{es ? "¿Qué velos puedo devolver?" : "Which veils can I return?"}</h2>
          <p>
            {es
              ? "Aceptamos devoluciones por defectos, daños durante el envío y otros problemas de calidad. No aceptamos devoluciones si cambiaste de opinión o si modificaste, dañaste o lavaste el velo de forma incorrecta."
              : "We accept returns for defects, damage during shipping and other quality issues. We can’t accept returns for a change of mind or for veils you’ve altered, damaged or washed incorrectly."}
          </p>
        </section>
        <section id="exchanges" className={styles.section}>
          <h2>{es ? "¿Puedo elegir otro color?" : "Can I choose another color?"}</h2>
          <p>
            {es
              ? "Sí. Si tu velo está sin usar y en su empaque original, puedes cambiarlo por otro color del mismo modelo, sujeto a disponibilidad. Indica en tu correo qué color prefieres."
              : "Yes. You can exchange an unused veil in its original packaging for a different color of the same style, subject to availability. Tell us which color you’d like when you email us."}
          </p>
        </section>
        <section id="refunds" className={styles.section}>
          <h2>{es ? "¿Cuándo recibiré mi reembolso?" : "When will I receive my refund?"}</h2>
          <p>
            {es
              ? "Una vez que recibamos y revisemos el velo, haremos el reembolso al mismo método de pago que usaste y te enviaremos un correo de confirmación. El importe puede tardar de 5 a 7 días hábiles en reflejarse, según tu banco o el emisor de tu tarjeta."
              : "Once we receive and inspect your returned veil, we’ll refund your original payment method and send a confirmation email. Allow 5–7 business days for the refund to appear, depending on your bank or card provider."}
          </p>
        </section>
        <p className={styles.note}>
          <Link href="/faq#care">{es ? "Cómo cuidar el encaje" : "How to care for lace"}</Link>
          <span className="mx-3" aria-hidden="true">·</span>
          <Link href="/faq#shipping">{es ? "Preguntas sobre envíos" : "Shipping questions"}</Link>
        </p>
      </div>
    </div>
  );
}
