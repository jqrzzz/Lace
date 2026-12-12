import { SUPPORT_EMAIL } from "@/app/api/contact/message";
import JsonLd from "@/components/JsonLd";
import Link from "@/components/StoreLink";
import { isLaceDbConfigured } from "@/lib/db";
import { isEmailConfigured } from "@/lib/email";
import { getLocale, localize, type LocaleParams } from "@/lib/i18n";
import { absoluteUrl, brandName, pageMetadata } from "@/lib/seo";
import styles from "../faq/Care.module.css";
import ContactForm from "./ContactForm";

type Props = { params: LocaleParams };
const title = { es: "Contacta al taller", en: "Contact the studio" };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  return pageMetadata(
    "/contact",
    title[lang],
    lang === "es"
      ? "Escribe a Lace by La Luz si tienes dudas sobre velos, pedidos, donaciones, ventas al mayoreo o prensa. Solemos responder en 1 o 2 días hábiles."
      : "Ask Lace by La Luz about a church veil, an order, matched gifts, wholesale or press. We typically reply by email within 1–2 business days.",
    undefined, lang,
  );
}

// Choose the delivery path at request time. Never report a simulated send as delivered.
export const dynamic = "force-dynamic";

type ContactProps = Props & { searchParams: Promise<{ subject?: string | string[] }> };

export default async function ContactPage({ params, searchParams }: ContactProps) {
  const lang = await getLocale(params);
  const es = lang === "es";
  const inboxReady = isLaceDbConfigured();
  const { subject } = await searchParams;
  const topic = subject === "press" || subject === "wholesale" || subject === "mission" ||
    subject === "order" || subject === "church" ? subject : "product";

  return (
    <div className={styles.spread}>
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "ContactPage",
        url: absoluteUrl(localize("/contact", lang)),
        inLanguage: es ? "es-MX" : "en-US",
        name: title[lang],
        mainEntity: {
          "@type": "OnlineStore",
          "@id": absoluteUrl("/#organization"),
          name: brandName,
          email: SUPPORT_EMAIL,
        },
      }} />
      <header>
        {topic === "church" ? (
          <>
            <p className={styles.eyebrow}>{es ? "De una comunidad a otra" : "From one community to another"}</p>
            <h1>{es ? <>Velos para tu <em>iglesia</em></> : <>Veils for your <em>church</em></>}</h1>
            <p className={styles.lead}>{es
              ? "Cuéntanos dónde se reúne tu comunidad y cuántos velos necesita. Revisamos cada solicitud en privado."
              : "Tell us where your community gathers and how many veils you need. We review each request privately."}</p>
            <div className={styles.note}>
              <p className={styles.eyebrow}>{es ? "Después de solicitar" : "After you request"}</p>
              <p>{es
                ? "Si hay velos disponibles, te escribiremos para coordinar los detalles. La solicitud no garantiza una entrega."
                : "If veils are available, we’ll email you to arrange the details. A request does not guarantee delivery."}</p>
              <p><Link href="/mission">{es ? "Conoce nuestra misión" : "How the giving program works"}</Link></p>
            </div>
          </>
        ) : <>
            <p className={styles.eyebrow}>{es ? "Atención al cliente" : "Customer care"}</p>
            <h1>{es ? <>Contacta al <em>taller</em></> : <>Contact the <em>studio</em></>}</h1>
            <p className={styles.lead}>
              {es
                ? "¿Necesitas ayuda para elegir un velo o saber cómo va tu pedido? Solemos responder en 1 o 2 días hábiles."
                : "Choosing a veil or checking on an order? We typically reply within 1–2 business days."}
            </p>
            <div className={styles.note}>
              <p className={styles.eyebrow}>{es ? "Escríbenos" : "Email us"}</p>
              <p><a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></p>
              <p>{es
                ? <>Para solicitar un <Link href="/returns">cambio o una devolución</Link>, envíanos por correo tu número de pedido y las fotos que quieras adjuntar.</>
                : <>For a <Link href="/returns">return or exchange</Link>, email your order number and any photos directly to us.</>}
              </p>
            </div>
            <div className={styles.note}>
              <p className={styles.eyebrow}>{es ? "Colección Viajera" : "Traveler Collection"}</p>
              <p>{es
                ? <>¿Tienes una iglesia en mente? <Link href="/traveler/contribute">Comparte una idea o un recuerdo</Link> en nuestro formulario privado.</>
                : <>Have a church in mind? <Link href="/traveler/contribute">Share a motif or a memory</Link> using our private contributor form.</>}
              </p>
            </div>
        </>}
      </header>
      <ContactForm key={topic} topic={topic} canSend={inboxReady || isEmailConfigured()} inboxReady={inboxReady} />
    </div>
  );
}
