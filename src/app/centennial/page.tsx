import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import s from "@/app/story/Editorial.module.css";

export const metadata = pageMetadata(
  "/centennial",
  "La Luz del Mundo Centennial, 1926–2026",
  "Trace three generations of our family in La Luz del Mundo and discover the commemorative lace veil we designed for the church’s centennial in Guadalajara.",
);

const milestones = [
  {
    year: "1926",
    title: "Guadalajara, México",
    text: "La Luz del Mundo begins in the city where our family now finishes each lace veil by hand.",
  },
  {
    year: "1970s",
    title: "Our grandmother’s veil",
    text: "Our grandmother joins the church and sews her own veil. Our mother still keeps it folded in tissue.",
  },
  {
    year: "1990s",
    title: "A gift for our mother",
    text: "Our grandmother gives our mother her first veil to wear to worship.",
  },
  {
    year: "2020s",
    title: "Lace by La Luz",
    text: "A third generation carries on the practice of giving a veil. Our founder starts setting one aside for another sister with every veil sold.",
  },
  {
    year: "2026",
    title: "The centennial",
    text: "One hundred years after the founding of the church, our family marks the occasion with a commemorative design.",
  },
];

export default function CentennialPage() {
  return (
    <>
      <header className={s.century}>
        <div className={s.page}>
          <p className={s.eyebrow}>Guadalajara, México</p>
          <p className={s.years}>1926–2026</p>
          <h1>A century of <em>La Luz del Mundo</em></h1>
          <div className={s.actions}>
            <a href="#timeline" className={s.link}>Our family timeline</a>
            <a href="#commemorative" className={s.link}>The Centennial veil</a>
          </div>
        </div>
      </header>

      <div className={s.page}>
        <section className={s.columns} id="timeline">
          <div>
            <p className={s.eyebrow}>Our family timeline</p>
            <h2>Three generations <em>in worship</em></h2>
            <div className={s.actions}>
              <Link href="/story" className={s.link}>Meet our family</Link>
            </div>
          </div>
          <ol className={s.list + " " + s.timeline}>
            {milestones.map(({ year, title, text }) => (
              <li key={year}>
                <span className={s.year}>{year}</span>
                <div>
                  <h3>{title}</h3>
                  <p className={s.copy}>{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="commemorative" className={s.columns + " " + s.ruled}>
          <div>
            <p className={s.eyebrow}>Design preview</p>
            <h2>The <em>Centennial</em> veil</h2>
          </div>
          <div>
            <div className={s.copy}>
              <p>
                The smallest detail is a pair of dates. Fine gold thread
                spells out <em>1926–2026</em> on the lace.
              </p>
              <p>
                Our design calls for one hundred veils, numbered by hand
                from 1/100 to 100/100. We’ve chosen a silk pouch to hold
                each piece and a letter from our family to go beside it.
              </p>
              <p>For current availability, see the shop.</p>
            </div>
            <div className={s.actions}>
              <Link href="/shop" className="studio-button">Browse the shop</Link>
              <Link href="/journal/one-hundred-years-of-light" className={s.link}>
                Read our centennial reflection
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
