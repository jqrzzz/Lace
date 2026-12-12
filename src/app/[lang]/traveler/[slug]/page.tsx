import Image from "next/image";
import { notFound } from "next/navigation";
import JsonLd from "@/components/JsonLd";
import Link from "@/components/StoreLink";
import { SaveButton } from "@/components/traveler/Passport";
import { ContributeBand, PassportLink, Stamp } from "@/components/traveler/Collection";
import Pendant, { finishes } from "@/components/traveler/Pendant";
import HemStudy from "@/components/traveler/HemStudy";
import { TRAVELER_PRICE } from "@/lib/collections";
import { getLocale, localize } from "@/lib/i18n";
import { absoluteUrl, breadcrumbs, pageMetadata } from "@/lib/seo";
import { EDITIONS, embroideryAlt, localizeEdition } from "@/lib/traveler";
import Gallery, { PrintCard } from "./Gallery";
import s from "./Edition.module.css";

type Props = { params: Promise<{ lang: string; slug: string }> };

export function generateStaticParams() {
  return EDITIONS.map(({ slug }) => ({ slug }));
}

async function getEdition({ params }: Props) {
  const lang = await getLocale(params);
  const { slug } = await params;
  const index = EDITIONS.findIndex(edition => edition.slug === slug);
  if (index === -1) notFound();
  return { index, lang, edition: localizeEdition(EDITIONS[index], lang) };
}

export async function generateMetadata(props: Props) {
  const { edition, lang } = await getEdition(props);
  const es = lang === "es";
  const title = es
    ? `Chalina de encaje de ${edition.city} · Colección Viajera`
    : `${edition.city} Lace Veil · Traveler Collection`;
  const metal = finishes[edition.finish][lang].toLowerCase();
  const description = embroideryAlt(edition, lang) + (es
    ? `. Descubre la chalina corta con el nombre de ${edition.city} bordado y un dije de 19 mm en tono ${metal}.`
    : `. Explore a short chalina with ${edition.city} stitched along the hem and a 19 mm pendant in a ${metal} finish.`);
  return pageMetadata(edition.href, title, description, edition.href + "/opengraph-image", lang);
}

export default async function EditionPage(props: Props) {
  const { index, edition, lang } = await getEdition(props);
  const es = lang === "es";
  const next = EDITIONS[(index + 1) % EDITIONS.length];
  const collection = es ? "Colección Viajera" : "Traveler Collection";
  const lace = es ? `Encaje color ${edition.color.toLowerCase()}` : `${edition.color} lace`;
  const metal = finishes[edition.finish][lang];
  const inscription = es
    ? `Dije de 19 mm en tono ${metal.toLowerCase()} con la roseta de Lace by La Luz grabada.`
    : `A 19 mm pendant with a ${metal.toLowerCase()} finish, engraved with the Lace by La Luz rosette.`;
  const stitching = es
    ? `Al borde de la chalina, las letras de «${edition.city}» siguen la curva del encaje junto al motivo de la ciudad.`
    : `Along the edge of the chalina, the letters of “${edition.city}” follow the curve of the lace beside the city’s motif.`;
  return (
    <>
      <JsonLd data={[
        breadcrumbs([[collection, "/traveler"], [edition.city, edition.href]], lang),
        {
          "@context": "https://schema.org", "@type": "CreativeWork",
          name: edition.city + " · " + collection, url: absoluteUrl(localize(edition.href, lang)),
          inLanguage: es ? "es-MX" : "en-US", creativeWorkStatus: es ? "Diseño en desarrollo" : "Design preview",
          creator: { "@id": absoluteUrl("/#organization") },
          isPartOf: { "@type": "CollectionPage", url: absoluteUrl(localize("/traveler", lang)) },
          description: [edition.story, edition.stitch, stitching, inscription].join(" "),
          image: [absoluteUrl(edition.detail), absoluteUrl(edition.portrait)],
        },
      ]} />
      <section className="studio-width edition-page">
        <nav className="studio-row" aria-label={collection}>
          <Link href="/traveler" className="studio-link">{es ? "Todos los destinos" : "All destinations"}</Link>
          <PassportLink lang={lang} />
        </nav>
        <div className={"edition-spread " + s.spread}>
          <Gallery edition={edition} />
          <div>
            <div className="edition-heading">
              <div>
                <p className="studio-kicker">Nº {edition.number} · {edition.country}</p>
                <h1 className="studio-title">{edition.city}</h1>
              </div>
              <Stamp edition={edition} lang={lang} />
            </div>
            <p className="edition-text">{edition.story}</p>
            <div className="stitch-notes">
              <p className="studio-kicker">{edition.motif} · {lace}</p>
              <p className="text-sm leading-relaxed text-warm-gray mt-2">{edition.stitch}</p>
              <a href="#hem" className={s.jewel}>
                <Pendant finish={edition.finish} />
                <span>{es ? "Dije de la colección" : "Collection pendant"}<small>{metal} · 19 mm</small></span>
                <span>{es ? "Acercar" : "Inspect"}</span>
              </a>
              <div className={s.estimate}>
                <span>{es ? "Precio estimado" : "Estimated price"} · ${TRAVELER_PRICE} USD</span>
                <Link href={`/traveler?church=series-${edition.slug}#atlas`}>{es ? "Ver en el globo" : "Find on the globe"}</Link>
              </div>
            </div>
            <div className={s.shop}>
              <Link className="studio-button" href={`/design?church=series-${edition.slug}&design=${edition.slug}`}>{es ? "Personalizar chalina" : "Personalize this chalina"}</Link>
              <SaveButton edition={edition} />
            </div>
            <p className="text-sm leading-relaxed text-warm-gray mt-5">
              {es ? "Este diseño sigue en desarrollo. El velo aún no está a la venta." : "Design preview only. This veil is still in development."}{" "}
              <Link href="/shop" className="underline underline-offset-4">{es ? "Ver velos disponibles" : "Shop available veils"}</Link>
            </p>
          </div>
        </div>
        <section className={s.study} id="hem" aria-labelledby="hem-title">
          <div className={s.notes}>
            <p className="studio-kicker">{es ? "Detalles de la chalina" : "Chalina details"}</p>
            <h2 id="hem-title">{es ? <>Un nombre <em>bordado</em></> : <>A name in the <em>lace</em></>}</h2>
            <p>{stitching}</p>
            <p>{inscription} {es
              ? "Dos puntadas pasan por los ojillos y lo sujetan al borde reforzado de la chalina corta. El dije queda al ras del encaje."
              : "Two fine stitches pass through the eyelets into the reinforced edge of the short chalina, keeping the pendant flat against the lace."}</p>
            <PrintCard />
          </div>
          <HemStudy lang={lang} slug={edition.slug} />
          <div className={s.notes}>
            <h3>{es ? "¿Qué incluye el precio estimado?" : "What goes into the estimate?"}</h3>
            <p>{es
              ? "Como en la colección Esenciales, contamos el encaje, el acabado a mano y un segundo velo para regalar por cada uno que se venda. En la Colección Viajera se suma el trabajo de preparar y bordar las letras y el símbolo de cada destino."
              : "As with Essentials, we budget for the lace, hand finishing and a second veil to give for each one sold. For Traveler, we add the time it takes to prepare and stitch each destination’s lettering and symbol."}</p>
          </div>
        </section>
        <div className="studio-row mt-12 flex-wrap">
          <Link className="studio-link" href={`/journey#${edition.communityId}`}>{es ? "Ver ejemplo de donación" : "View sample giving story"}</Link>
          <Link className="studio-link" href={next.href}>{es ? "Siguiente" : "Next"} · {next.city}</Link>
        </div>
      </section>
      <ContributeBand lang={lang} />
      <article className="keepsake">
        <Image src={edition.detail} width={758} height={502} alt="" unoptimized loading="eager" />
        <div>
          <Stamp edition={edition} lang={lang} />
          <p className="studio-kicker">{collection} · Nº {edition.number}</p>
          <h2>{edition.city}, {edition.country}</h2>
          <p>{es ? "Diseño de chalina" : "Chalina design"}</p>
          <p>{edition.motif} · {lace}</p>
          <p>{es ? "Dije" : "Pendant"} · {metal} · 19 mm</p>
          <p className="keepsake-note">{es ? "Un recuerdo de este lugar" : "A memory from this place"}</p>
          <Image width={122} height={39} src="/brand/lace-by-la-luz.svg" alt="Lace by La Luz" unoptimized loading="eager" />
        </div>
      </article>
    </>
  );
}
