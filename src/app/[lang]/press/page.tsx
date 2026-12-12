import Image from "next/image";
import { SUPPORT_EMAIL } from "@/app/api/contact/message";
import Link from "@/components/StoreLink";
import { getLocale, type LocaleParams } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import { EDITIONS, embroideryAlt, localizeEdition } from "@/lib/traveler";
import styles from "../faq/Care.module.css";
import press from "./Press.module.css";

type Props = { params: LocaleParams };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return pageMetadata(
    "/press",
    es ? "Sala de prensa y logotipos" : "Press kit and logo downloads",
    es
      ? "Descarga los logotipos de Lace by La Luz y el catálogo de la Colección Viajera. Conoce nuestros velos de encaje y solicita entrevistas o fotografías."
      : "Download the Lace by La Luz logos and Traveler Collection lookbook, read about our church veils and contact the studio for interviews and photography.",
    undefined, lang,
  );
}

const artwork = [
  { file: "lace-by-la-luz", label: { en: "Logo", es: "Logotipo" }, width: 242, height: 76 },
  { file: "lace-by-la-luz-ivory", label: { en: "Ivory logo", es: "Logotipo marfil" }, width: 242, height: 76 },
  { file: "rosette", label: { en: "Rosette", es: "Roseta" }, width: 100, height: 100 },
];

export default async function PressPage({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  const subject = es ? "Consulta de prensa" : "Press inquiry";
  const editions = EDITIONS.map(edition => localizeEdition(edition, lang));

  return (
    <div className={styles.spread}>
      <header>
        <p className={styles.eyebrow}>Lace by La Luz</p>
        <h1>{es ? <>Sala de <em>prensa</em></> : <>Press <em>kit</em></>}</h1>
        <p className={styles.lead}>
          {es
            ? "En nuestro taller familiar de Guadalajara, México, hacemos a mano los acabados de cada velo para la iglesia con encaje de Bali, Indonesia. Por cada velo vendido, apartamos otro para una hermana de otra comunidad de fe."
            : "Our family sources lace in Bali, Indonesia, and finishes each church veil by hand in Guadalajara, Mexico. For every veil purchased, we set one aside for a sister in another church community."}
        </p>
        <div className={styles.note}>
          <p className={styles.eyebrow}>{es ? "Entrevistas y fotografías" : "Interviews & photography"}</p>
          <p>
            {es
              ? <>Para solicitar una entrevista con la fundadora, retratos o fotografías de los velos, indica el nombre de tu medio y la fecha de cierre al <Link href="/contact?subject=press">escribir al taller</Link>.</>
              : <>For founder interviews, portraits or product photographs, please include your publication and deadline when you <Link href="/contact?subject=press">contact the studio</Link>.</>}
          </p>
          <p><a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`}>{SUPPORT_EMAIL}</a></p>
        </div>
      </header>
      <div>
        <section className={styles.section}>
          <h2>{es ? "Logotipos" : "Logo artwork"}</h2>
          <ul className={press.artwork}>
            {artwork.map(({ file, label, width, height }) => (
              <li key={file}>
                <a href={`/brand/${file}.svg`} download>
                  <span className={file === "lace-by-la-luz-ivory" ? press.wine : press.linen}>
                    <Image src={`/brand/${file}.svg`} width={width} height={height} unoptimized alt="" />
                  </span>
                  {label[lang]} (SVG)
                </a>
              </li>
            ))}
          </ul>
        </section>
        <section className={styles.section}>
          <h2>{es ? "Colección Viajera" : "Traveler Collection"}</h2>
          <p>
            {es
              ? "En el borde de cada velo aparece un detalle de la ciudad que lo inspiró. Son propuestas independientes y no implican el respaldo de ninguna iglesia."
              : "Each design takes one detail from a city and traces it along the hem of a veil. These independent previews do not imply church endorsement."}
          </p>
          <ul className={press.studies}>
            {editions.map(edition => (
              <li key={edition.slug}>
                <Link href={edition.href}>
                  <Image src={edition.detail} width={758} height={502} unoptimized alt={embroideryAlt(edition, lang)} />
                  {edition.city}
                </Link>
              </li>
            ))}
          </ul>
          <a href={es ? "/brand/coleccion-viajera.pdf" : "/brand/traveler-collection.pdf"} hrefLang={lang} download className={styles.action}>
            {es ? "Descargar catálogo (PDF)" : "Download Traveler lookbook (PDF)"}
          </a>
        </section>
        <section className={styles.section}>
          <h2>{es ? "Información para medios" : "Background for writers"}</h2>
          <div className={styles.question}>
            <h3>{es ? "Una familia de Guadalajara" : "A family in Guadalajara"}</h3>
            <p>
              {es
                ? <>Conoce <Link href="/story">la historia de nuestra familia</Link> y descubre por qué bordamos los años 1926–2026 en hilo dorado en el <Link href="/centennial">velo del centenario</Link>.</>
                : <>Read <Link href="/story">our family story</Link> and see how the years 1926–2026 appear in gold thread on our <Link href="/centennial">centennial design</Link>.</>}
            </p>
          </div>
          <div className={styles.question}>
            <h3>{es ? "Cómo entregamos cada regalo" : "How the matched gift works"}</h3>
            <p>
              {es
                ? <>Nuestro <Link href="/mission">programa de donaciones</Link> trabaja con las iglesias para entregar cada velo. Solicita al taller las cifras actuales o una historia con autorización para publicarla.</>
                : <>Our <Link href="/mission">giving program</Link> works with church communities to place each gift. For current figures or a story with permission to publish, please ask the studio.</>}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
