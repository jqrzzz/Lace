import Image from "next/image";
import Link from "next/link";
import { SUPPORT_EMAIL } from "@/app/api/contact/message";
import { pageMetadata } from "@/lib/seo";
import { EDITIONS } from "@/lib/traveler";
import styles from "../faq/Care.module.css";
import press from "./Press.module.css";

export const metadata = pageMetadata(
  "/press",
  "Press kit and logo downloads",
  "Download the Lace by La Luz logos and Traveler Collection lookbook, read about our church veils and contact the studio for interviews and photography.",
);

const artwork = [
  { file: "lace-by-la-luz", label: "Logo", width: 242, height: 76 },
  { file: "lace-by-la-luz-ivory", label: "Ivory logo", width: 242, height: 76 },
  { file: "rosette", label: "Rosette", width: 100, height: 100 },
];

export default function PressPage() {
  return (
    <div className={styles.spread}>
      <header>
        <p className={styles.eyebrow}>Lace by La Luz</p>
        <h1>Press <em>kit</em></h1>
        <p className={styles.lead}>
          Our family sources lace in Bali, Indonesia, and finishes each church veil by hand
          in Guadalajara, Mexico. For every veil purchased, we set one aside for a sister in another church community.
        </p>
        <div className={styles.note}>
          <p className={styles.eyebrow}>Interviews &amp; photography</p>
          <p>
            For founder interviews, portraits or product photographs,
            please include your publication and deadline when you <Link href="/contact?subject=press">contact the studio</Link>.
          </p>
          <p><a href={`mailto:${SUPPORT_EMAIL}?subject=Press%20inquiry`}>{SUPPORT_EMAIL}</a></p>
        </div>
      </header>
      <div>
        <section className={styles.section}>
          <h2>Logo artwork</h2>
          <ul className={press.artwork}>
            {artwork.map(({ file, label, width, height }) => (
              <li key={file}>
                <a href={`/brand/${file}.svg`} download>
                  <span className={file === "lace-by-la-luz-ivory" ? press.wine : press.linen}>
                    <Image src={`/brand/${file}.svg`} width={width} height={height} unoptimized alt="" />
                  </span>
                  {label} (SVG)
                </a>
              </li>
            ))}
          </ul>
        </section>
        <section className={styles.section}>
          <h2>Traveler Collection</h2>
          <p>
            Each design takes one detail from a city and traces it along the hem of a veil.
            These independent previews do not imply church endorsement.
          </p>
          <ul className={press.studies}>
            {EDITIONS.map(({ slug, city, motif, detail, href }) => (
              <li key={slug}>
                <Link href={href}>
                  <Image src={detail} width={758} height={502} unoptimized alt={`${motif} lace study`} />
                  {city}
                </Link>
              </li>
            ))}
          </ul>
          <a href="/brand/traveler-collection.pdf" download className={styles.action}>Download Traveler lookbook (PDF)</a>
        </section>
        <section className={styles.section}>
          <h2>Background for writers</h2>
          <div className={styles.question}>
            <h3>A family in Guadalajara</h3>
            <p>
              Read <Link href="/story">our family story</Link> and see how the years 1926–2026
              appear in gold thread on our <Link href="/centennial">centennial design</Link>.
            </p>
          </div>
          <div className={styles.question}>
            <h3>How the matched gift works</h3>
            <p>
              Our <Link href="/mission">giving program</Link> works with church communities
              to place each gift. For current figures or a story with permission to publish, please ask the studio.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
