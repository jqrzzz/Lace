import JsonLd from "@/components/JsonLd";
import Link from "@/components/StoreLink";
import { FAQ } from "@/lib/agent/knowledge";
import { getLocale, localize, type Locale, type LocaleParams } from "@/lib/i18n";
import { absoluteUrl, pageMetadata } from "@/lib/seo";
import { preguntas } from "./questions.es";
import styles from "./Care.module.css";

type Props = { params: LocaleParams };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return pageMetadata(
    "/faq",
    es ? "Preguntas frecuentes sobre velos, envíos y cuidados" : "Church veil FAQs, shipping and lace care",
    es
      ? "Resuelve tus dudas sobre tallas, envíos en Estados Unidos, cambios de color y cuidado del encaje de Bali. Propón una iglesia para la Colección Viajera."
      : "Find answers about sizing, US shipping, color exchanges, caring for Bali lace and suggesting a church for the Traveler Collection.",
    undefined, lang,
  );
}

const labels = {
  shipping: { en: "Orders & shipping", es: "Pedidos y envíos" },
  fit: { en: "Choosing a veil", es: "Cómo elegir tu velo" },
  care: { en: "Lace care", es: "Cuidado del encaje" },
  traveler: { en: "Traveler Collection", es: "Colección Viajera" },
  giving: { en: "Giving & heritage", es: "Misión y tradición" },
} satisfies Record<(typeof FAQ)[number]["topic"], Record<Locale, string>>;

export default async function FAQPage({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  const entries = es ? preguntas : FAQ;
  const sections = Object.entries(labels).map(([id, label]) => ({
    id,
    label: label[lang],
    questions: entries.filter(entry => entry.topic === id),
  }));

  return (
    <div className={styles.spread}>
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        url: absoluteUrl(localize("/faq", lang)),
        inLanguage: es ? "es-MX" : "en-US",
        mainEntity: sections.flatMap(({ questions }) => questions.map(({ q, a }) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        }))),
      }} />
      <header className={styles.index}>
        <p className={styles.eyebrow}>{es ? "Atención al cliente" : "Customer care"}</p>
        <h1>{es ? <>Preguntas <em>frecuentes</em></> : <>Frequently asked <em>questions</em></>}</h1>
        <nav className={styles.topics} aria-label={es ? "Temas de consulta" : "Question topics"}>
          {sections.map(({ id, label }, index) => (
            <a key={id} href={`#${id}`}>
              <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              {label}
            </a>
          ))}
        </nav>
        <p className={styles.note}>
          {es ? "¿Necesitas ayuda con tu pedido?" : "Need help with an order?"}{" "}
          <Link href="/contact">{es ? "Escríbenos" : "Contact us"}</Link>
        </p>
      </header>
      <div>
        {sections.map(({ id, label, questions }) => (
          <section key={id} id={id} className={styles.section} aria-labelledby={`title-${id}`}>
            <h2 id={`title-${id}`}>{label}</h2>
            {questions.map(({ q, a, link }) => (
              <div key={q} className={styles.question}>
                <h3>{q}</h3>
                <p>{a}</p>
                {link && <Link href={link.href}>{link.label}</Link>}
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
