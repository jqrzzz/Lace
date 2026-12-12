import Image from "next/image";
import Link from "@/components/StoreLink";
import { getLocale, type LocaleParams } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import Artwork from "./Artwork";
import s from "./Editorial.module.css";

type Props = { params: LocaleParams };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return pageMetadata(
    "/story",
    es ? "La familia detrás de nuestros velos de encaje" : "The Family Behind Our Church Veils",
    es
      ? "Conoce a la familia de Lace by La Luz. Descubre cómo la costumbre de usar velo para orar inspiró nuestro taller en Guadalajara y nuestra misión de regalar velos."
      : "Meet the family behind Lace by La Luz and learn how a tradition of wearing lace veils to worship led to a workshop in Guadalajara and a one-for-one gift.",
    undefined, lang,
  );
}

export default async function StoryPage({ params }: Props) {
  const es = (await getLocale(params)) === "es";
  return (
    <article className={s.page}>
      <header className={s.spread}>
        <div>
          <p className={s.eyebrow}>{es ? "Nuestra historia" : "Our story"}</p>
          <h1>{es ? <>Tres generaciones <em>de encaje</em></> : <>Three generations <em>in lace</em></>}</h1>
          <p className={s.lead}>
            {es
              ? "Nuestra abuela cosió su propio velo para ir a la iglesia. Mamá todavía lo guarda doblado en papel de china. Hoy nuestra familia hace velos de encaje para las mujeres que los usan al orar."
              : "Our grandmother sewed her own church veil. Our mother still keeps it folded in tissue. Today, our family makes lace veils for women who wear them to worship."}
          </p>
          <div className={s.actions}>
            <Link href="/founder" className={s.link}>
              {es ? "Lee la carta de nuestra fundadora" : "Read our founder’s letter"}
            </Link>
          </div>
        </div>
        <figure className={s.figure}>
          <Image
            src="/images/founders.jpeg"
            alt={es ? "Nuestra fundadora junto a su hermana" : "Our founder and her sister"}
            width={1093}
            height={1457}
            sizes="(min-width: 1300px) 505px, (min-width: 752px) 40vw, 90vw"
            preload
          />
          <figcaption>
            {es ? "Archivo familiar · Nuestra fundadora y su hermana en La Luz del Mundo." : "Family archive · Our founder and her sister at La Luz del Mundo."}
          </figcaption>
        </figure>
      </header>

      <section className={s.spread + " " + s.ruled}>
        <div>
          <p className={s.eyebrow}>{es ? "Así empezamos" : "The beginning"}</p>
          <h2>{es ? <>Un velo para <em>otra hermana</em></> : <>A veil for <em>another sister</em></>}</h2>
          <div className={s.copy + " " + s.afterHeading}>
            <p>
              {es
                ? "Desde hace tres generaciones, nuestra familia forma parte de La Luz del Mundo. De niña, nuestra fundadora veía cómo su mamá se acomodaba el velo sobre el cabello antes de orar."
                : "For three generations, our family has worshipped at La Luz del Mundo. Our founder grew up watching her mother smooth a veil over her hair before prayer."}
            </p>
            <p>
              {es
                ? "En la iglesia se dio cuenta de que algunas hermanas no tenían un velo propio. Así nació Lace by La Luz. Por cada velo que compras, apartamos otro para regalarlo a una hermana por medio de su congregación."
                : "At church, she noticed that some sisters came without a veil of their own. That’s how Lace by La Luz began. For every veil you buy, we set one aside to give to another sister through her congregation."}
            </p>
          </div>
          <div className={s.actions}>
            <Link href="/craft" className={s.link}>{es ? "Visita el taller" : "Inside the workroom"}</Link>
            <Link href="/mission" className={s.link}>{es ? "Cómo regalamos velos" : "How we give"}</Link>
            <Link href="/centennial" className={s.link}>{es ? "Nuestra familia a través de los años" : "Our family timeline"}</Link>
          </div>
        </div>
        <Artwork name="dressing" es={es} caption={es ? "Antes de la oración" : "Before prayer"} />
      </section>

      <section className={s.spread + " " + s.ruled}>
        <figure className={s.figure}>
          <Image
            src="/images/traveler/guadalajara.webp"
            alt={es ? "Rayos de sol bordados en hilo dorado sobre encaje marfil" : "Gold rays embroidered on ivory lace"}
            width={758}
            height={502}
            sizes="(min-width: 1300px) 555px, (min-width: 752px) 44vw, 90vw"
          />
          <figcaption>
            {es ? "Boceto del velo Guadalajara de la Colección Viajera." : "Design preview for the Guadalajara Traveler veil."}
          </figcaption>
        </figure>
        <div>
          <p className={s.eyebrow}>{es ? "El taller" : "The workshop"}</p>
          <h2>{es ? <>A mano en <em>Guadalajara</em></> : <>By hand in <em>Guadalajara</em></>}</h2>
          <p className={s.lead}>
            {es
              ? "Elegimos el encaje en Bali y damos los últimos toques a cada velo a mano en Guadalajara, México. La luz de la mañana en esta ciudad inspiró el pequeño sol bordado en hilo dorado de la Colección Viajera."
              : "We choose lace in Bali and finish each veil by hand in Guadalajara, México. The morning light in this city inspired the tiny sun embroidered in gold for our Traveler Collection."}
          </p>
          <div className={s.actions}>
            <Link href="/shop" className="studio-button">{es ? "Ver velos" : "Shop veils"}</Link>
            <Link href="/traveler/guadalajara" className={s.link}>
              {es ? "Conoce el diseño de Guadalajara" : "See the Guadalajara design"}
            </Link>
          </div>
        </div>
      </section>
      <p className={s.credit}>
        {es
          ? "La fotografía de nuestra fundadora pertenece al archivo familiar. Las ilustraciones que acompañan nuestras historias se crearon con ayuda de inteligencia artificial."
          : "The photograph of our founder comes from our family archive. The illustrations accompanying our stories were created with the help of AI."}
      </p>
    </article>
  );
}
