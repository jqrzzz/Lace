import Link from "next/link";
import { SUPPORT_EMAIL } from "@/app/api/contact/message";
import { pageMetadata } from "@/lib/seo";
import styles from "../faq/Care.module.css";
import info from "../Information.module.css";

export const metadata = pageMetadata(
  "/privacy",
  "Privacy policy",
  "Learn how Lace by La Luz handles orders, payments, saved Traveler designs and private contributions, and how to request deletion of your personal data.",
);

export default function PrivacyPolicyPage() {
  return (
    <article className={styles.spread}>
      <header className={styles.index}>
        <p className={styles.eyebrow}>Lace by La Luz</p>
        <h1>Privacy <em>policy</em></h1>
        <p className={styles.lead}>
          How we use your information when you shop, save a design or write to the studio.
        </p>
        <nav className={styles.topics} aria-label="Privacy topics">
          <a href="#traveler">Traveler Collection</a>
          <a href="#payments">Payments</a>
          <a href="#providers">Service providers</a>
          <a href="#deletion">Data deletion</a>
        </nav>
        <p className={styles.note}><Link href="/terms">Terms of service</Link></p>
      </header>
      <div className={info.copy}>
        <section id="collection">
          <h2>What we collect</h2>
          <p>
            When you place an order or create an account, we collect your name, email address
            and shipping address to deliver your veil and keep you updated. If you email us
            or use our contact form, we keep a record of the conversation to help answer your questions.
          </p>
        </section>

        <section id="traveler">
          <h2>Traveler Collection</h2>
          <p>
            Your <Link href="/traveler/passport">passport</Link> stores saved designs in this browser.
            Remove a stamp or clear local site data to delete it.
          </p>
          <p>
            When you send a <Link href="/traveler/contribute">contribution</Link>, we keep your contact
            details, the church and location you share, and your note for private review and follow-up.
            We ask separately before publishing your story or using your design.
            Please leave out other people’s personal details.
          </p>
        </section>

        <section id="payments">
          <h2>Payment information</h2>
          <p>
            Stripe processes all payments. Your card number, expiration date and security code go
            directly to Stripe. We never see, handle or store those details on our servers.
            Stripe complies with the Payment Card Industry Data Security Standard (PCI DSS).
            Read <a href="https://stripe.com/privacy">Stripe’s privacy policy</a> for details.
          </p>
        </section>

        <section id="use">
          <h2>How we use your information</h2>
          <p>
            We use your information to fulfill your order, send shipping confirmations and answer
            your questions. If you sign up for our newsletter, we’ll send occasional updates about
            new veils, mission stories and special offers. You can unsubscribe at any time with one click.
          </p>
        </section>

        <section id="cookies">
          <h2>Browser storage, cookies and analytics</h2>
          <p>
            We use browser storage and cookies to keep your shopping bag working and remember
            your preferences. When enabled, Google Analytics helps us understand how visitors find
            the site, which pages they visit and which shopping features they use.
            We use aggregate reports to improve the site without identifying individual shoppers.
          </p>
        </section>

        <section id="providers">
          <h2>Service providers</h2>
          <p>
            We never sell, rent or trade your personal information. We work with service providers
            for site hosting, storage, email delivery, payments and shipping.
          </p>
          <p>
            If you use our separate concierge API, OpenAI or Anthropic may process your question
            and recent messages when AI assistance is enabled. Please keep personal details and
            private stories out of these requests.
          </p>
          <p>
            Our team may use AI in a private workspace to review order details or draft replies
            to general support requests. We exclude Traveler submissions from the assistant’s inbox tools.
          </p>
        </section>

        <section id="deletion">
          <h2>Data retention and deletion</h2>
          <p>
            We keep order information as long as needed to fulfill our service to you and meet
            legal obligations, including tax and accounting requirements. To request deletion of
            your personal data, email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
            We’ll handle your request within 30 days.
          </p>
        </section>

        <section id="security">
          <h2>Protecting your information</h2>
          <p>
            We take reasonable measures to protect your personal information from unauthorized
            access, loss or misuse. Our site uses encryption to protect data transmitted between
            your browser and our servers.
          </p>
        </section>

        <section id="changes">
          <h2>Changes to this policy</h2>
          <p>
            We’ll post changes on this page and update the date below.
            For significant changes, we’ll let you know by email.
          </p>
        </section>

        <section id="contact">
          <h2>Privacy questions</h2>
          <p>
            If you have questions about how we handle your information, please
            email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
          </p>
        </section>
        <p className={styles.note}>Last updated <time dateTime="2026-12">December 2026</time></p>
      </div>
    </article>
  );
}
