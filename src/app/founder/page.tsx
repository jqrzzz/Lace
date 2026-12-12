import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import s from "@/app/story/Editorial.module.css";

export const metadata = pageMetadata(
  "/founder",
  "A Letter from Our Founder",
  "Our founder remembers the women who taught her to wear a veil to worship and shares why Lace by La Luz gives a veil for every one sold.",
);

export default function FounderPage() {
  return (
    <article className={s.page}>
      <header className={s.centered}>
        <p className={s.eyebrow}>Lace by La Luz</p>
        <h1>A letter from <em>our founder</em></h1>
        <p className={s.dateline}>
          Written in the centennial year, <time dateTime="2026">2026</time>
        </p>
      </header>

      <div className={s.letter + " " + s.ruled}>
        <p className={s.salutation}>Dear sister,</p>
        <p>
          I grew up watching the women in my family prepare for worship.
          My grandmother folding her veil. My mother smoothing hers over her
          hair with a quiet tenderness I will never forget. I remember being
          small and thinking, <em>this is what love looks like when it
          doesn’t need words.</em>
        </p>
        <p>
          For three generations, our family has worshipped at La Luz del Mundo.
          This year, as the church celebrates one hundred years, I keep
          thinking about all the sisters across the world who share those
          familiar gestures.
        </p>
        <p>
          That is why I started Lace by La Luz. I wanted to make veils that
          felt worthy of the moments they would witness. Soft enough to honor
          a grandmother’s memory. Beautiful enough that a young sister,
          standing in worship for the first time, feels she is wearing
          something made <em>for her</em>.
        </p>
        <p>
          I wanted every purchase to become a gift to a sister who might
          otherwise have no veil of her own. One veil to the sister who
          ordered it. One veil to the sister she may never meet. That’s the
          kind of sisterhood I grew up watching my mother practice without
          ever giving it a name.
        </p>
        <p>
          Thank you for believing that small, beautiful things matter.
          Thank you for trusting our family with yours. And thank you for
          walking into the next hundred years with us.
        </p>
        <p>With love and light,</p>
        <p className={s.signature}>La Luz</p>
        <p className={s.eyebrow}>Founder · Lace by La Luz</p>
        <nav aria-label="More family stories" className={s.actions}>
          <Link href="/story" className={s.link}>Our family story</Link>
          <Link href="/centennial" className={s.link}>The centennial year</Link>
        </nav>
      </div>
    </article>
  );
}
