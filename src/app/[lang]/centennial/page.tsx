import Image from "next/image";
import Link from "@/components/StoreLink";
import { getLocale, type LocaleParams } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import Artwork from "../story/Artwork";
import a from "../story/Album.module.css";
import s from "../story/Editorial.module.css";

type Props = { params: LocaleParams };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return pageMetadata(
    "/centennial",
    es ? "Centenario de La Luz del Mundo, 1926–2026" : "La Luz del Mundo Centennial, 1926–2026",
    es
      ? "Recorre tres generaciones de nuestra familia en La Luz del Mundo y conoce el velo de encaje que diseñamos para celebrar el centenario de la iglesia en Guadalajara."
      : "Trace three generations of our family in La Luz del Mundo and discover the commemorative lace veil we designed for the church’s centennial in Guadalajara.",
    undefined, lang,
  );
}

export default async function CentennialPage({ params }: Props) {
  const es = (await getLocale(params)) === "es";
  const milestones = [
    {
      year: "1926",
      title: "Guadalajara, México",
      text: es
        ? "La Luz del Mundo nace en la ciudad donde hoy nuestra familia da los últimos toques a cada velo de encaje."
        : "La Luz del Mundo begins in the city where our family now finishes each lace veil by hand.",
    },
    {
      year: es ? "Años 70" : "1970s",
      title: es ? "El velo de nuestra abuela" : "Our grandmother’s veil",
      text: es
        ? "Nuestra abuela se une a la iglesia y cose su propio velo. Mamá aún lo guarda doblado en papel de china."
        : "Our grandmother joins the church and sews her own veil. Our mother still keeps it folded in tissue.",
    },
    {
      year: es ? "Años 90" : "1990s",
      title: es ? "Un regalo para mamá" : "A gift for our mother",
      text: es
        ? "Nuestra abuela le regala a mamá su primer velo para ir a la iglesia."
        : "Our grandmother gives our mother her first veil to wear to worship.",
    },
    {
      year: es ? "Década de 2020" : "2020s",
      title: "Lace by La Luz",
      text: es
        ? "Una tercera generación conserva la costumbre de regalar un velo. Por cada velo que vende, nuestra fundadora empieza a apartar otro para una hermana."
        : "A third generation carries on the practice of giving a veil. Our founder starts setting one aside for another sister with every veil sold.",
    },
    {
      year: "2026",
      title: es ? "El centenario" : "The centennial",
      text: es
        ? "A cien años de la fundación de la iglesia, nuestra familia celebra con un diseño conmemorativo."
        : "One hundred years after the founding of the church, our family marks the occasion with a commemorative design.",
    },
  ];

  return (
    <article className={a.album}>
      <header className={a.century}>
        <Image src="/images/story/courtyard.webp" fill unoptimized preload className={a.backdrop} alt="" />
        <div>
          <p className={a.overline}>Guadalajara, México</p>
          <p className={a.years}>1926–2026</p>
          <h1>{es ? "Un siglo de " : "A century of "}<em>La Luz del Mundo</em></h1>
          <div className={s.actions}>
            <a href="#timeline" className={s.link}>{es ? "Nuestra historia familiar" : "Our family timeline"}</a>
            <a href="#commemorative" className={s.link}>{es ? "El velo del Centenario" : "The Centennial veil"}</a>
          </div>
        </div>
      </header>

      <div className={s.page}>
        <section className={s.columns} id="timeline">
          <div className={a.timelineAside}>
            <p className={s.eyebrow}>{es ? "Nuestra historia familiar" : "Our family timeline"}</p>
            <h2>{es ? <>Tres generaciones <em>en oración</em></> : <>Three generations <em>in worship</em></>}</h2>
            <Artwork name="generations" es={es} caption={es ? "De madre a hija" : "From mother to daughter"} />
            <div className={s.actions}>
              <Link href="/story" className={s.link}>{es ? "Conoce a nuestra familia" : "Meet our family"}</Link>
            </div>
          </div>
          <ol className={a.timeline}>
            {milestones.map(({ year, title, text }) => (
              <li key={year}>
                <span className={a.year}>{year}</span>
                <div>
                  <h3>{title}</h3>
                  <p className={s.copy}>{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="commemorative" className={a.commemorative}>
          <div>
            <p className={s.eyebrow}>{es ? "Avance del diseño" : "Design preview"}</p>
            <h2>{es ? <>El velo del <em>Centenario</em></> : <>The <em>Centennial</em> veil</>}</h2>
            <div className={s.copy + " " + s.afterHeading}>
              <p>
                {es
                  ? <>Un hilo dorado sigue las ondas del encaje. Las fechas <em>1926–2026</em> van en la tarjeta de recuerdo.</>
                  : <>A fine gold-toned thread follows the scallops of the lace. The keepsake card carries the dates <em>1926–2026</em>.</>}
              </p>
              <p>
                {es
                  ? "Para esta serie de cien velos, proponemos numerar las tarjetas a mano, del 1/100 al 100/100. Cada velo iría en una bolsita de seda con una carta de nuestra familia."
                  : "For this series of one hundred veils, we plan to number the cards by hand from 1/100 to 100/100. Each veil would come in a silk pouch with a letter from our family."}
              </p>
              <p>{es
                ? "Para la orilla reforzada de la chalina proponemos un dije redondo de 19 mm en tono oro con la roseta grabada."
                : "For the reinforced edge of this chalina, we’re exploring a round 19 mm pendant with our rosette engraved in a gold-tone finish."}</p>
            </div>
            <div className={s.actions}>
              <Link href="/shop" className="studio-button">{es ? "Ir a la tienda" : "Browse the shop"}</Link>
              <Link href="/journal/one-hundred-years-of-light" className={s.link}>
                {es ? "Lee nuestra reflexión sobre el centenario" : "Read our centennial reflection"}
              </Link>
            </div>
          </div>
          <figure>
            <Image src="/images/pendant/gold.webp" width={621} height={621} unoptimized className={a.medallion}
              alt={es ? "Dije dorado con la roseta grabada, sujeto al encaje marfil por dos ojillos" : "Engraved gold-tone rosette pendant stitched to ivory lace through two eyelets"} />
            <figcaption>{es ? "Ilustración ampliada · Tono oro sobre marfil" : "Enlarged illustration · Gold tone on ivory"}</figcaption>
          </figure>
        </section>
      </div>
    </article>
  );
}
