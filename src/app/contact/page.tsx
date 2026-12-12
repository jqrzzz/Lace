import Link from "next/link";
import { SUPPORT_EMAIL } from "@/app/api/contact/message";
import JsonLd from "@/components/JsonLd";
import { isLaceDbConfigured } from "@/lib/db";
import { isEmailConfigured } from "@/lib/email";
import { absoluteUrl, brandName, pageMetadata } from "@/lib/seo";
import styles from "../faq/Care.module.css";
import ContactForm from "./ContactForm";

export const metadata = pageMetadata(
  "/contact",
  "Contact the studio",
  "Ask Lace by La Luz about a church veil, an order, matched gifts, wholesale or press. We typically reply by email within 1–2 business days.",
);

// Choose the delivery path at request time. Never report a simulated send as delivered.
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ subject?: string | string[] }> };

export default async function ContactPage({ searchParams }: Props) {
  const { subject } = await searchParams;
  const topic = subject === "press" || subject === "wholesale" || subject === "mission" ||
    subject === "order" ? subject : "product";

  return (
    <div className={styles.spread}>
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "ContactPage",
        url: absoluteUrl("/contact"),
        name: "Contact the studio",
        mainEntity: {
          "@type": "OnlineStore",
          "@id": absoluteUrl("/#organization"),
          name: brandName,
          email: SUPPORT_EMAIL,
        },
      }} />
      <header>
        <p className={styles.eyebrow}>Customer care</p>
        <h1>Contact the <em>studio</em></h1>
        <p className={styles.lead}>
          Choosing a veil or checking on an order? We typically reply within 1–2 business days.
        </p>
        <div className={styles.note}>
          <p className={styles.eyebrow}>Email us</p>
          <p><a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></p>
          <p>For a <Link href="/returns">return or exchange</Link>, email your order number and any photos directly to us.</p>
        </div>
        <div className={styles.note}>
          <p className={styles.eyebrow}>Traveler Collection</p>
          <p>
            Have a church in mind? <Link href="/traveler/contribute">Share a motif or a memory</Link> using our
            private contributor form.
          </p>
        </div>
      </header>
      <ContactForm key={topic} topic={topic} canSend={isLaceDbConfigured() || isEmailConfigured()} />
    </div>
  );
}
