import Link from "@/components/StoreLink";
import { getLocale, type LocaleParams } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import Artwork from "../story/Artwork";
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
    <>
      <header className={s.century}>
        <div className={s.page}>
          <p className={s.eyebrow}>Guadalajara, México</p>
          <p className={s.years}>1926–2026</p>
          <h1>{es ? "Un siglo de " : "A century of "}<em>La Luz del Mundo</em></h1>
          <div className={s.actions}>
            <a href="#timeline" className={s.link}>{es ? "Nuestra historia familiar" : "Our family timeline"}</a>
            <a href="#commemorative" className={s.link}>{es ? "El velo del Centenario" : "The Centennial veil"}</a>
          </div>
        </div>
      </header>

      <div className={s.page}>
        <section className={s.columns} id="timeline">
          <div className={s.timelineAside}>
            <p className={s.eyebrow}>{es ? "Nuestra historia familiar" : "Our family timeline"}</p>
            <h2>{es ? <>Tres generaciones <em>en oración</em></> : <>Three generations <em>in worship</em></>}</h2>
            <Artwork name="generations" es={es} caption={es ? "De madre a hija" : "From mother to daughter"} />
            <div className={s.actions}>
              <Link href="/story" className={s.link}>{es ? "Conoce a nuestra familia" : "Meet our family"}</Link>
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
            <p className={s.eyebrow}>{es ? "Avance del diseño" : "Design preview"}</p>
            <h2>{es ? <>El velo del <em>Centenario</em></> : <>The <em>Centennial</em> veil</>}</h2>
          </div>
          <div>
            <div className={s.copy}>
              <p>
                {es
                  ? <>El detalle más pequeño son dos fechas. En el encaje se lee <em>1926–2026</em>, bordado en hilo dorado.</>
                  : <>The smallest detail is a pair of dates. Fine gold thread spells out <em>1926–2026</em> on the lace.</>}
              </p>
              <p>
                {es
                  ? "El diseño contempla cien velos numerados a mano, del 1/100 al 100/100. Elegimos una bolsita de seda para guardar cada pieza junto con una carta de nuestra familia."
                  : "Our design calls for one hundred veils, numbered by hand from 1/100 to 100/100. We’ve chosen a silk pouch to hold each piece and a letter from our family to go beside it."}
              </p>
              <p>{es ? "Consulta la disponibilidad en la tienda." : "For current availability, see the shop."}</p>
            </div>
            <div className={s.actions}>
              <Link href="/shop" className="studio-button">{es ? "Ir a la tienda" : "Browse the shop"}</Link>
              <Link href="/journal/one-hundred-years-of-light" className={s.link}>
                {es ? "Lee nuestra reflexión sobre el centenario" : "Read our centennial reflection"}
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
