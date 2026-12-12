import Link from "next/link";
import { SUPPORT_EMAIL } from "@/app/api/contact/message";
import { pageMetadata } from "@/lib/seo";
import styles from "../faq/Care.module.css";

export const metadata = pageMetadata(
  "/returns",
  "Veil returns and color exchanges",
  "Contact Lace by La Luz within 14 days of delivery for a quality return or color exchange. Learn which veils qualify and how to request a refund.",
);

export default function ReturnsPage() {
  return (
    <div className={styles.spread}>
      <header>
        <p className={styles.eyebrow}>Customer care</p>
        <h1>Returns &amp; <em>exchanges</em></h1>
        <p className={styles.lead}>
          If you spot a flaw in the lace or need a different color, email us within <strong>14 days of delivery</strong>.
        </p>
        <div className={styles.note}>
          <p className={styles.eyebrow}>Start a request</p>
          <p>
            <a href={`mailto:${SUPPORT_EMAIL}?subject=Veil%20return%20or%20exchange`}>{SUPPORT_EMAIL}</a>
          </p>
          <p>Include your order number and the reason for your request. For a quality issue, attach a photo of the problem.</p>
          <p>We’ll reply with instructions within 1–2 business days.</p>
        </div>
      </header>
      <div>
        <section className={styles.section}>
          <h2>Which veils can I return?</h2>
          <p>
            We accept returns for defects, damage during shipping and other quality issues.
            We can’t accept returns for a change of mind or for veils you’ve altered, damaged or washed incorrectly.
          </p>
        </section>
        <section id="exchanges" className={styles.section}>
          <h2>Can I choose another color?</h2>
          <p>
            Yes. You can exchange an unused veil in its original packaging for a different color of the same style,
            subject to availability. Tell us which color you’d like when you email us.
          </p>
        </section>
        <section id="refunds" className={styles.section}>
          <h2>When will I receive my refund?</h2>
          <p>
            Once we receive and inspect your returned veil, we’ll refund your original payment method
            and send a confirmation email. Allow 5–7 business days for the refund to appear,
            depending on your bank or card provider.
          </p>
        </section>
        <p className={styles.note}>
          <Link href="/faq#care">How to care for lace</Link>
          <span className="mx-3" aria-hidden="true">·</span>
          <Link href="/faq#shipping">Shipping questions</Link>
        </p>
      </div>
    </div>
  );
}
