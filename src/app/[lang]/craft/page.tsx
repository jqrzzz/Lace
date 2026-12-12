import Image from "next/image";
import Link from "@/components/StoreLink";
import JsonLd from "@/components/JsonLd";
import ThreadFilm from "@/components/craft/ThreadFilm";
import { getLocale, type LocaleParams } from "@/lib/i18n";
import { pageMetadata, breadcrumbs } from "@/lib/seo";
import Bench from "./Bench";
import s from "./Craft.module.css";

type Props = { params: LocaleParams };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  return pageMetadata("/craft", lang === "es" ? "Nuestro oficio en Guadalajara" : "Our Craft in Guadalajara",
    lang === "es" ? "Mira cómo elegimos, cortamos y terminamos el encaje de nuestros velos para la iglesia. Explora el diseño de nuestro dije de roseta."
      : "Explore how our lace church veils are selected, cut and finished by hand in Guadalajara. See our rosette pendant design in motion.",
    "/craft/opengraph-image", lang);
}

export default async function CraftPage({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return (
    <>
      <JsonLd data={breadcrumbs([[es ? "Nuestro oficio" : "Our craft", "/craft"]], lang)} />
      <header className={s.cover}>
        <Image priority unoptimized fill alt={es ? "Ilustración del taller de encaje" : "Illustrated view of the lace workroom"} src="/images/craft/seamstress.webp" />
        <div>
          <p>{es ? "Nuestro oficio · Guadalajara" : "Our craft · Guadalajara"}</p>
          <h1>{es ? <>El arte de <em>hacer un velo</em></> : <>The making <em>of a veil</em></>}</h1>
          <a href="#step-1">{es ? "Entrar al taller" : "Enter the workroom"}</a>
        </div>
      </header>
      <p className={s.caption}>{es ? "Un recorrido ilustrado por el taller · Cuatro etapas" : "An illustrated visit to the workroom · Four chapters"}</p>
      <Bench lang={lang} />
      <section id="rosette" className={s.finale}>
        <div>
          <p className="studio-kicker">{es ? "Una prueba de luz" : "A study in light"}</p>
          <h2>{es ? <>Doce pétalos, <em>un destello</em></> : <>Twelve petals, <em>one glint</em></>}</h2>
          <p>{es
            ? "Al moverse la luz sobre el metal, aparece el grabado de nuestra flor. En esta animación ampliamos el diseño del dije de La Luz."
            : "Follow the light across the polished rim and into the fine lines of each petal. This short film magnifies the engraving we’re developing for the La Luz pendant."}</p>
          <Link className="studio-link" href="/#signature">{es ? "Ver el dije sobre el encaje" : "See the pendant on lace"}</Link>
        </div>
        <ThreadFilm lang={lang} />
      </section>
      <aside className={s.end}>
        <p>{es ? "Con cada velo que eliges, apartamos otro para una hermana." : "For every veil you choose, we set one aside for a sister."}</p>
        <Link href="/impact" className="studio-link">{es ? "Ver el informe de entregas" : "Read the giving report"}</Link>
        <Link href="/lookbook" className="studio-button">{es ? "Ver el catálogo" : "View the lookbook"}</Link>
      </aside>
    </>
  );
}
