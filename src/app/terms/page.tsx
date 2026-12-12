import Link from "next/link";
import { SUPPORT_EMAIL } from "@/app/api/contact/message";
import { pageMetadata } from "@/lib/seo";
import styles from "../faq/Care.module.css";
import info from "../Information.module.css";

export const metadata = pageMetadata(
  "/terms",
  "Terms of service",
  "Read the Lace by La Luz terms for veil orders and pre-orders, prices, payments, US shipping, matched gifts and the use of our photographs and designs.",
);

export default function TermsOfServicePage() {
  return (
    <article className={styles.spread}>
      <header className={styles.index}>
        <p className={styles.eyebrow}>Lace by La Luz</p>
        <h1>Terms of <em>service</em></h1>
        <p className={styles.lead}>
          The terms that apply when you visit our site or order a veil from the studio.
        </p>
        <nav className={styles.topics} aria-label="Terms topics">
          <a href="#pre-orders">Pre-orders</a>
          <a href="#shipping">Shipping</a>
          <a href="#giving">Matched gifts</a>
          <a href="#content">Use of our work</a>
        </nav>
        <p className={styles.note}><Link href="/privacy">Privacy policy</Link></p>
      </header>
      <div className={info.copy}>
        <section id="acceptance">
          <h2>Acceptance of terms</h2>
          <p>
            By browsing or purchasing from Lace by La Luz, you agree to these terms.
            If you have questions, please <Link href="/contact">contact us</Link> before placing an order.
          </p>
        </section>

        <section id="products">
          <h2>Product descriptions</h2>
          <p>
            We do our best to describe and photograph every veil accurately.
            Handcrafting each veil from Bali lace naturally produces slight variations in color,
            pattern and texture. These small differences do not qualify as defects.
          </p>
        </section>

        <section id="pricing">
          <h2>Pricing</h2>
          <p>
            All prices are in US dollars and include the cost of your veil and the matching
            veil we give through our <Link href="/mission">giving program</Link>. Price changes
            will not affect orders that have already been placed and confirmed.
          </p>
        </section>

        <section id="pre-orders">
          <h2>Pre-orders</h2>
          <p>
            We occasionally offer pre-orders for upcoming styles or restocks. We process payment
            at the time of purchase and ship your veil as soon as it’s ready. We’ll keep you
            updated on timing by email. The same <Link href="/returns">return policy</Link> applies
            to pre-orders and regular orders.
          </p>
        </section>

        <section id="payment">
          <h2>Payment</h2>
          <p>
            We accept major credit and debit cards. Stripe processes all payments securely.
            We do not store your card details. By placing an order, you confirm that you are
            authorized to use the payment method provided.
          </p>
        </section>

        <section id="shipping">
          <h2>Shipping</h2>
          <p>
            We ship within the United States only. Standard shipping typically takes 5–7 business
            days from the date your order is fulfilled. Once your veil ships, you’ll receive
            a confirmation email with tracking information. We are not responsible for delays
            caused by the shipping carrier, weather or other circumstances beyond our control.
          </p>
          <p><Link href="/faq#shipping">Shipping rates and order questions</Link></p>
        </section>

        <section id="giving">
          <h2>Matched gifts</h2>
          <p>
            Each veil purchased funds a matching veil for a woman in need at a sister church.
            We group donated veils into shipments and send them periodically to partner churches
            around the world. We cannot guarantee a specific recipient, destination or delivery
            timeline for a gifted veil. Our mission updates will keep you informed about where
            donated veils are going.
          </p>
        </section>

        <section id="content">
          <h2>Intellectual property</h2>
          <p>
            All content on this site, including photography, product names, logos, copy and
            design, belongs to Lace by La Luz. You may share our content on social media with
            proper credit. Otherwise, please obtain our written permission before reproducing,
            distributing or using it for commercial purposes.
          </p>
        </section>

        <section id="liability">
          <h2>Limitation of liability</h2>
          <p>
            Lace by La Luz provides this site and our products “as is.” We cannot be held
            liable for indirect, incidental or consequential damages arising from your use
            of our site or products. Our total liability for any claim related to a purchase
            will not exceed the amount you paid for that order.
          </p>
        </section>

        <section id="changes">
          <h2>Changes to these terms</h2>
          <p>
            We may update these terms from time to time. When we do, we’ll revise the date
            at the bottom of this page. Continued use of the site after changes are posted
            means you accept the updated terms.
          </p>
        </section>

        <section id="contact">
          <h2>Questions about these terms</h2>
          <p>
            Email the studio at <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
          </p>
        </section>
        <p className={styles.note}>Last updated <time dateTime="2026-04">April 2026</time></p>
      </div>
    </article>
  );
}
