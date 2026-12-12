import Image from "next/image";
import { SUPPORT_EMAIL } from "@/app/api/contact/message";
import Link from "@/components/StoreLink";
import Pendant, { finishes } from "@/components/traveler/Pendant";
import { getLocale, type LocaleParams } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import { EDITIONS, embroideryAlt, localizeEdition } from "@/lib/traveler";
import s from "./Press.module.css";

type Props = { params: LocaleParams };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return pageMetadata(
    "/press",
    es ? "Sala de prensa y logotipos" : "Press kit and logo downloads",
    es
      ? "Descarga los logotipos de Lace by La Luz y el catálogo de la Colección Viajera. Conoce nuestras chalinas cortas de encaje y solicita entrevistas o fotografías."
      : "Download the Lace by La Luz logos and Traveler Collection lookbook, read about our short lace chalinas and contact the studio for interviews and photography.",
    undefined, lang,
  );
}

const artwork = [
  { file: "lace-by-la-luz", label: { en: "Burgundy logo", es: "Logotipo vino" }, width: 242, height: 76 },
  { file: "lace-by-la-luz-ivory", label: { en: "Ivory logo", es: "Logotipo marfil" }, width: 242, height: 76 },
  { file: "rosette", label: { en: "Rosette", es: "Roseta" }, width: 100, height: 100 },
];

export default async function PressPage({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  const subject = es ? "Consulta de prensa" : "Press inquiry";
  const editions = EDITIONS.map(edition => localizeEdition(edition, lang));
  const download = es ? "/brand/coleccion-viajera.pdf" : "/brand/traveler-collection.pdf";

  return (
    <article className={s.press}>
      <header className={s.intro}>
        <div className={s.title}>
          <p className="studio-kicker">Lace by La Luz · Guadalajara</p>
          <h1>{es ? <>Sala de <em>prensa</em></> : <>Press <em>kit</em></>}</h1>
          <p className={s.lead}>
            {es
              ? "En nuestro taller familiar de Guadalajara damos el acabado a mano a cada chalina de encaje de Bali. Por cada velo que vendemos, apartamos otro para una hermana."
              : "In our family workshop in Guadalajara, we finish each short chalina by hand using lace from Bali. For every veil purchased, we set one aside for a sister."}
          </p>
          <div className={s.actions}>
            <a href={download} hrefLang={lang} download className="studio-button">
              {es ? "Descargar catálogo (PDF)" : "Download Traveler lookbook (PDF)"}
            </a>
            <a className="studio-link" href="#logos">{es ? "Logotipos" : "Logo artwork"}</a>
          </div>
        </div>
        <a className={s.table} href={download} hrefLang={lang} download>
          <span className="sr-only">{es ? "Descargar catálogo (PDF)" : "Download lookbook (PDF)"}</span>
          <Image src="/images/shop/grace-detail.webp" fill unoptimized priority alt="" />
          <div className={s.book}>
            <span>Lace by La Luz</span>
            <div>{es ? <>Colección <em>Viajera</em></> : <>The Traveler <em>Collection</em></>}</div>
            <Pendant finish="gold" />
            <small>{es ? "Serie 01" : "Series 01"}</small>
          </div>
        </a>
      </header>

      <section className={s.editions}>
        <div className={s.heading}>
          <div>
            <p className="studio-kicker">{es ? "Propuestas · Serie 01" : "Design studies · Series 01"}</p>
            <h2>{es ? <>Colección <em>Viajera</em></> : <>Traveler <em>Collection</em></>}</h2>
          </div>
          <p>{es
            ? "Cada chalina corta lleva el nombre de una ciudad y su símbolo bordados. Dos pequeños ojales permiten coser el dije de 19 mm al borde reforzado. La roseta grabada cambia de tono según el encaje."
            : "A city name and a symbol are embroidered on each short chalina. Two small eyelets let the 19 mm pendant sit flat against the reinforced edge. The engraved rosette takes on a different finish with each shade of lace."}</p>
        </div>
        <fieldset className={s.switch}>
          <legend className="sr-only">{es ? "Detalle de la chalina" : "Chalina detail"}</legend>
          <label><input type="radio" name="study" value="pendant" defaultChecked />{es ? "Dijes" : "Pendants"}</label>
          <label><input type="radio" name="study" value="motif" />{es ? "Bordados" : "Embroidery"}</label>
        </fieldset>
        <ul className={s.studies}>
          {editions.map(edition => (
            <li key={edition.slug}>
              <Link href={edition.href}>
                <div className={s.detail}>
                  <Image className={s.metal} src={`/images/pendant/${edition.finish}.webp`} width={621} height={621} unoptimized
                    alt={es ? "Dije con la roseta grabada en la orilla de la chalina" : "Engraved rosette pendant at the edge of the chalina"} />
                  <Image className={s.motif} src={edition.detail} width={758} height={502} unoptimized alt={embroideryAlt(edition, lang)} />
                </div>
                <div className={s.city}><span>{edition.city}</span><small>{edition.number}</small></div>
                <p>{edition.color} · {finishes[edition.finish][lang]}</p>
              </Link>
            </li>
          ))}
        </ul>
        <p className={s.disclosure}>{es
          ? "Ilustraciones de propuestas independientes de la marca. No implican el respaldo de ninguna iglesia."
          : "Illustrations of independent studio proposals. No church endorsement is implied."}</p>
      </section>

      <section id="logos" className={s.identity}>
        <p className="studio-kicker">{es ? "Identidad visual" : "Visual identity"}</p>
        <h2>{es ? <>Los <em>logotipos</em></> : <>Logo <em>artwork</em></>}</h2>
        <ul className={s.artwork}>
          {artwork.map(({ file, label, width, height }) => (
            <li key={file}>
              <a href={`/brand/${file}.svg`} download>
                <span className={file === "lace-by-la-luz-ivory" ? s.wine : s.linen}>
                  <Image src={`/brand/${file}.svg`} width={width} height={height} unoptimized alt="" />
                </span>
                <span>{label[lang]}</span><small>SVG</small>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className={s.media}>
        <div>
          <p className="studio-kicker">{es ? "Información para medios" : "For the media"}</p>
          <h2>{es ? <>Entrevistas y <em>fotografías</em></> : <>Interviews &amp; <em>photography</em></>}</h2>
          <p>{es
            ? <>Para solicitar una entrevista con la fundadora o fotografías de las chalinas, incluye el nombre de tu medio y la fecha de cierre al <Link href="/contact?subject=press">escribir al taller</Link>.</>
            : <>For founder interviews or product photography, please include your publication and deadline when you <Link href="/contact?subject=press">contact the studio</Link>.</>}</p>
          <a className={s.email} href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`}>{SUPPORT_EMAIL}</a>
        </div>
        <div className={s.notes}>
          <h3>{es ? "Una familia de Guadalajara" : "A family in Guadalajara"}</h3>
          <p>{es
            ? <>Conoce <Link href="/story">la historia de nuestra familia</Link> y descubre por qué bordamos los años 1926–2026 en el <Link href="/centennial">velo del centenario</Link>.</>
            : <>Read <Link href="/story">our family story</Link> and see how we embroidered the years 1926–2026 on our <Link href="/centennial">centennial design</Link>.</>}</p>
          <h3>{es ? "Cómo entregamos cada regalo" : "How the matched gift works"}</h3>
          <p>{es
            ? <>Consulta cómo <Link href="/mission">entregamos los velos</Link>. Solicita al taller las cifras actuales o una historia con permiso para publicarla.</>
            : <>Learn <Link href="/mission">how we deliver each gift</Link>. For current figures or a story with permission to publish, please ask the studio.</>}</p>
        </div>
      </section>
    </article>
  );
}
