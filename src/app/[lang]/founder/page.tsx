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
    <article className={s.page}>
      <header className={s.centered}>
        <p className={s.eyebrow}>Lace by La Luz</p>
        <h1>{es ? <>Carta de <em>nuestra fundadora</em></> : <>A letter from <em>our founder</em></>}</h1>
        <p className={s.dateline}>
          {es ? "Escrita en el año del centenario, " : "Written in the centennial year, "}
          <time dateTime="2026">2026</time>
        </p>
      </header>

      <div className={s.letterLayout + " " + s.ruled}>
        <div className={s.letterArt}>
          <Artwork name="hymn" es={es} preload caption={es ? "Entre himnos y encaje" : "Hymns and lace"} />
        </div>
        <div className={s.letter}>
          {es ? <Carta /> : <Letter />}
          <p className={s.signature}>La Luz</p>
          <p className={s.eyebrow}>{es ? "Fundadora" : "Founder"} · Lace by La Luz</p>
          <nav aria-label={es ? "Más historias de nuestra familia" : "More family stories"} className={s.actions}>
            <Link href="/story" className={s.link}>{es ? "Nuestra historia familiar" : "Our family story"}</Link>
            <Link href="/centennial" className={s.link}>{es ? "El año del centenario" : "The centennial year"}</Link>
          </nav>
        </div>
      </div>
    </article>
  );
}

function Carta() {
  return (
    <>
      <p className={s.salutation}>Querida hermana,</p>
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
