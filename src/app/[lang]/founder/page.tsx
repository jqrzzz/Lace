import Link from "@/components/StoreLink";
import { getLocale, type LocaleParams } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import Image from "next/image";
import Artwork from "../story/Artwork";
import s from "../story/Editorial.module.css";
import a from "../story/Album.module.css";

type Props = { params: LocaleParams };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return pageMetadata(
    "/founder",
    es ? "Carta de nuestra fundadora" : "A Letter from Our Founder",
    es
      ? "Nuestra fundadora recuerda a las mujeres que le enseñaron a usar el velo para orar y cuenta por qué en Lace by La Luz regalamos un velo por cada uno que vendemos."
      : "Our founder remembers the women who taught her to wear a veil to worship and shares why Lace by La Luz gives a veil for every one sold.",
    undefined, lang,
  );
}

export default async function FounderPage({ params }: Props) {
  const es = (await getLocale(params)) === "es";
  return (
    <article className={a.correspondence}>
      <header className={a.letterCover}>
        <div>
          <p className={a.overline}>Guadalajara, México</p>
          <h1>{es ? <>Carta de <em>nuestra fundadora</em></> : <>A letter from <em>our founder</em></>}</h1>
          <p className={a.dateline}>
            {es ? "Escrita en el año del centenario, " : "Written in the centennial year, "}
            <time dateTime="2026">2026</time>
          </p>
          <a href="#letter" className={a.lineLink}>{es ? "Leer la carta" : "Read the letter"}</a>
        </div>
        <Image fill unoptimized preload className={a.backdrop} src="/images/story/hymn.webp"
          alt={es ? "Un himnario y una chalina sobre una banca de madera" : "A hymnal and lace chalina on a wooden pew"}/>
      </header>

      <div className={a.letterLayout} id="letter">
        <aside className={a.letterArt}>
          <Artwork name="generations" es={es} caption={es ? "De madre a hija" : "From mother to daughter"} />
          <Link href="/story" className={s.link}>{es ? "Nuestra historia familiar" : "Our family story"}</Link>
        </aside>
        <div className={a.letter}>
          {es ? <Carta /> : <Letter />}
          <p className={a.signature}>La Luz</p>
          <p className={s.eyebrow}>{es ? "Fundadora" : "Founder"} · Lace by La Luz</p>
          <nav aria-label={es ? "Más historias de nuestra familia" : "More family stories"} className={s.actions}>
            <Link href="/centennial" className={s.link}>{es ? "El año del centenario" : "The centennial year"}</Link>
            <Link href="/gift" className={s.link}>{es ? "Escribe una dedicatoria" : "Write a dedication"}</Link>
          </nav>
        </div>
      </div>
    </article>
  );
}

function Carta() {
  return (
    <>
      <p className={a.salutation}>Querida hermana,</p>
      <p>
        Crecí viendo a las mujeres de mi familia prepararse para ir a la
        iglesia. A mi abuela doblando su velo. A mi mamá acomodándose el
        suyo sobre el cabello con una ternura que nunca olvidaré. Recuerdo
        que de niña pensaba, <em>así se ve el amor cuando no hacen falta
        las palabras.</em>
      </p>
      <p>
        Mi familia lleva tres generaciones en La Luz del Mundo. Este año,
        en que la iglesia cumple cien años, pienso mucho en todas las
        hermanas del mundo que conocen de memoria esos mismos gestos.
      </p>
      <p>
        Por eso fundé Lace by La Luz. Quería hacer velos a la altura de los
        momentos que iban a acompañar. Que su suavidad nos trajera a la
        memoria a una abuela. Que fueran tan hermosos que una hermana joven,
        al ponerse de pie para orar por primera vez, sintiera que alguien
        había hecho ese velo <em>para ella</em>.
      </p>
      <p>
        Quería que cada compra se convirtiera en un regalo para una hermana
        que tal vez no tuviera un velo propio. Un velo para quien lo pidió
        y otro para una hermana que quizá nunca llegue a conocer. Así aprendí
        de mi mamá lo que significa ser hermanas, aunque ella nunca le
        pusiera nombre.
      </p>
      <p>
        Gracias por creer que las cosas pequeñas y hermosas importan.
        Gracias por confiarle a nuestra familia el cuidado de la tuya. Y
        gracias por caminar con nosotras hacia los próximos cien años.
      </p>
      <p>Con cariño y luz,</p>
    </>
  );
}

function Letter() {
  return (
    <>
      <p className={a.salutation}>Dear sister,</p>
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
        otherwise have no veil of her own. One veil to the sister who ordered
        it. One veil to the sister she may never meet. That’s the kind of
        sisterhood I grew up watching my mother practice without ever giving
        it a name.
      </p>
      <p>
        Thank you for believing that small, beautiful things matter.
        Thank you for trusting our family with yours. And thank you for
        walking into the next hundred years with us.
      </p>
      <p>With love and light,</p>
    </>
  );
}
