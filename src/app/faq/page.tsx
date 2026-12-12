import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import { FAQ } from "@/lib/agent/knowledge";
import { absoluteUrl, pageMetadata } from "@/lib/seo";
import styles from "./Care.module.css";

export const metadata = pageMetadata(
  "/faq",
  "Church veil FAQs, shipping and lace care",
  "Find answers about sizing, US shipping, color exchanges, caring for Bali lace and suggesting a church for the Traveler Collection.",
);

const labels = {
  shipping: "Orders & shipping",
  fit: "Choosing a veil",
  care: "Lace care",
  traveler: "Traveler Collection",
  giving: "Giving & heritage",
} satisfies Record<(typeof FAQ)[number]["topic"], string>;

const sections = Object.entries(labels).map(([id, label]) => ({
  id,
  label,
  questions: FAQ.filter(entry => entry.topic === id),
}));

export default function FAQPage() {
  return (
    <div className={styles.spread}>
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        url: absoluteUrl("/faq"),
        mainEntity: sections.flatMap(({ questions }) => questions.map(({ q, a }) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        }))),
      }} />
      <header className={styles.index}>
        <p className={styles.eyebrow}>Customer care</p>
        <h1>Frequently asked <em>questions</em></h1>
        <nav className={styles.topics} aria-label="Question topics">
          {sections.map(({ id, label }, index) => (
            <a key={id} href={`#${id}`}>
              <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              {label}
            </a>
          ))}
        </nav>
        <p className={styles.note}>Need help with an order? <Link href="/contact">Contact us</Link></p>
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
