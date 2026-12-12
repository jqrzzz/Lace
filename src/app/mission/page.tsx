import Image from "next/image";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import s from "@/app/story/Editorial.module.css";

export const metadata = pageMetadata(
  "/mission",
  "Our Buy One, Give One Mission",
  "For every church veil you buy, Lace by La Luz sets one aside for another woman. Learn how we prepare and share donated veils through church communities.",
);

export default function MissionPage() {
  return (
    <article className={s.page}>
      <header className={s.spread}>
        <div>
          <p className={s.eyebrow}>Our mission</p>
          <h1>One for you. <em>One for a sister.</em></h1>
          <p className={s.lead}>
            For every church veil you buy, we set aside a second veil for a
            woman who needs one. We work with local church leaders to reach
            sisters in new and growing congregations.
          </p>
          <div className={s.actions}>
            <Link href="/shop" className="studio-button">Shop veils</Link>
            <a href="#giving" className={s.link}>How giving works</a>
          </div>
        </div>
        <figure className={s.figure}>
          <Image
            src="/images/shop/grace-veil.webp"
            alt="Scalloped lace framing the face"
            width={440}
            height={575}
            sizes="(min-width: 1300px) 505px, (min-width: 752px) 40vw, 90vw"
            preload
          />
          <figcaption>The Grace veil, a design study.</figcaption>
        </figure>
      </header>

      <section id="giving" className={s.columns + " " + s.ruled}>
        <div>
          <p className={s.eyebrow}>Buy one, give one</p>
          <h2>How your gift <em>reaches her</em></h2>
          <div className={s.actions}>
            <Link href="/journey" className={s.link}>Explore the example map</Link>
          </div>
        </div>
        <ol className={s.list}>
          <li>
            <h3>Your order</h3>
            <p className={s.copy}>
              Once payment is confirmed, we record one gift for each veil in
              your order. There’s no extra step at checkout.
            </p>
          </li>
          <li>
            <h3>A separate shipment</h3>
            <p className={s.copy}>
              We send your order to your shipping address. We group the
              donated veils from several orders and match each shipment
              with a congregation.
            </p>
          </li>
          <li>
            <h3>At the church</h3>
            <p className={s.copy}>
              We send the veils to the church, where local leaders help
              identify the women who need them. We keep the names of
              recipients private.
            </p>
          </li>
        </ol>
      </section>

      <section className={s.centered + " " + s.ruled}>
        <h2>Know a church <em>we could help?</em></h2>
        <p className={s.lead}>
          Tell us where the congregation meets and how we can reach a local
          church leader. Please leave individual recipients’ names out of
          your message.
        </p>
        <div className={s.actions}>
          <Link href="/contact?subject=mission" className="studio-button">Contact us about giving</Link>
          <Link href="/story" className={s.link}>Our family story</Link>
        </div>
      </section>
    </article>
  );
}
