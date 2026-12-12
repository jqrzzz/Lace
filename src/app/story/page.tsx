import Image from "next/image";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import s from "./Editorial.module.css";

export const metadata = pageMetadata(
  "/story",
  "The Family Behind Our Church Veils",
  "Meet the family behind Lace by La Luz and learn how a tradition of wearing lace veils to worship led to a workshop in Guadalajara and a one-for-one gift.",
);

export default function StoryPage() {
  return (
    <article className={s.page}>
      <header className={s.spread}>
        <div>
          <p className={s.eyebrow}>Our story</p>
          <h1>Three generations <em>in lace</em></h1>
          <p className={s.lead}>
            Our grandmother sewed her own church veil. Our mother still keeps
            it folded in tissue. Today, our family makes lace veils for women
            who wear them to worship.
          </p>
          <div className={s.actions}>
            <Link href="/founder" className={s.link}>Read our founder’s letter</Link>
          </div>
        </div>
        <figure className={s.figure}>
          <Image
            src="/images/founders.jpeg"
            alt="Our founder and her sister at La Luz del Mundo"
            width={1093}
            height={1457}
            sizes="(min-width: 1300px) 505px, (min-width: 752px) 40vw, 90vw"
            preload
          />
          <figcaption>Our founder and her sister at La Luz del Mundo.</figcaption>
        </figure>
      </header>

      <section className={s.columns + " " + s.ruled}>
        <div>
          <p className={s.eyebrow}>The beginning</p>
          <h2>A veil for <em>another sister</em></h2>
        </div>
        <div>
          <div className={s.copy}>
            <p>
              For three generations, our family has worshipped at La Luz del
              Mundo. Our founder grew up watching her mother smooth a veil
              over her hair before prayer.
            </p>
            <p>
              At church, she noticed that some sisters came without a veil
              of their own. She started Lace by La Luz with a way for one
              woman to share that family tradition with another. For every
              veil you buy, we set one aside to give through a church community.
            </p>
          </div>
          <div className={s.actions}>
            <Link href="/mission" className={s.link}>How we give</Link>
            <Link href="/centennial" className={s.link}>Our family timeline</Link>
          </div>
        </div>
      </section>

      <section className={s.spread + " " + s.ruled}>
        <figure className={s.figure}>
          <Image
            src="/images/traveler/guadalajara.webp"
            alt="Gold rays embroidered on ivory lace"
            width={758}
            height={502}
            sizes="(min-width: 1300px) 555px, (min-width: 752px) 44vw, 90vw"
          />
          <figcaption>Design preview for the Guadalajara Traveler veil.</figcaption>
        </figure>
        <div>
          <p className={s.eyebrow}>The workshop</p>
          <h2>By hand in <em>Guadalajara</em></h2>
          <p className={s.lead}>
            We choose lace in Bali and finish each veil by hand in Guadalajara,
            México. The city is also the inspiration for a detail in our
            Traveler Collection, a small sunburst worked in gold.
          </p>
          <div className={s.actions}>
            <Link href="/shop" className="studio-button">Shop veils</Link>
            <Link href="/traveler/guadalajara" className={s.link}>See the Guadalajara design</Link>
          </div>
        </div>
      </section>
    </article>
  );
}
