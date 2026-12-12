import Image from "next/image";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import s from "@/app/story/Editorial.module.css";

export const metadata = pageMetadata(
  "/wholesale",
  "Wholesale Lace Veils for Retailers",
  "Request a wholesale line sheet, order minimums and lead times for lace veils hand-finished in Guadalajara. For bridal boutiques, church shops and online retailers.",
);

export default function WholesalePage() {
  return (
    <article className={s.page}>
      <header className={s.spread}>
        <div>
          <p className={s.eyebrow}>For retailers</p>
          <h1>Wholesale <em>lace veils</em></h1>
          <p className={s.lead}>
            We select lace in Bali and finish each veil by hand in Guadalajara,
            México. Our wholesale program welcomes bridal boutiques, church
            shops and online retailers.
          </p>
          <div className={s.actions}>
            <Link href="/contact?subject=wholesale" className="studio-button">Request a line sheet</Link>
            <Link href="/shop" className={s.link}>Browse the collection</Link>
          </div>
        </div>
        <figure className={s.figure}>
          <Image
            src="/images/shop/rosa-veil.webp"
            alt="Rose motifs on a sheer lace veil"
            width={440}
            height={575}
            sizes="(min-width: 1300px) 505px, (min-width: 752px) 40vw, 90vw"
            preload
          />
          <figcaption>The Rosa veil, a design study.</figcaption>
        </figure>
      </header>

      <section className={s.columns + " " + s.ruled}>
        <div>
          <p className={s.eyebrow}>Wholesale orders</p>
          <h2>Choosing veils <em>for your shop</em></h2>
        </div>
        <div className={s.list}>
          <section>
            <h3>What comes with each veil?</h3>
            <p className={s.copy}>
              Each veil arrives in our signature packaging, ready for
              display. We can share merchandising guides and the story behind
              our one-for-one giving program with your team.
            </p>
          </section>
          <section>
            <h3>Who can apply?</h3>
            <p className={s.copy}>
              Alongside bridal and faith retailers, we welcome modest fashion
              boutiques, gift stores and museum shops. Tell us what your
              customers look for in a veil.
            </p>
          </section>
          <section>
            <h3>How do I reorder?</h3>
            <p className={s.copy}>
              You’ll work with the same contact for orders, reorders and
              seasonal updates. Ask about lead times and availability if
              you’re interested in a limited edition.
            </p>
          </section>
        </div>
      </section>

      <section className={s.centered + " " + s.ruled}>
        <h2>Minimums and <em>lead times</em></h2>
        <p className={s.lead}>
          Send us your store name, city or website, the styles and quantities
          you’re considering, and when you’d like them to arrive. We’ll
          share our line sheet and confirm order minimums and timing.
        </p>
        <div className={s.actions}>
          <Link href="/contact?subject=wholesale" className="studio-button">Start a wholesale inquiry</Link>
        </div>
      </section>
    </article>
  );
}
