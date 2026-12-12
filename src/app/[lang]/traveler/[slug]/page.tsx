import Image from "next/image";
import { notFound } from "next/navigation";
import JsonLd from "@/components/JsonLd";
import Link from "@/components/StoreLink";
import { SaveButton } from "@/components/traveler/Passport";
import { ContributeBand, PassportLink, Stamp } from "@/components/traveler/Collection";
import { getLocale, localize } from "@/lib/i18n";
import { absoluteUrl, breadcrumbs, pageMetadata } from "@/lib/seo";
import { EDITIONS, embroideryAlt, localizeEdition } from "@/lib/traveler";
import Gallery, { PrintCard } from "./Gallery";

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
    ? `Velo de encaje de ${edition.city} · Colección Viajera`
    : `${edition.city} Lace Veil · Traveler Collection`;
  const description = embroideryAlt(edition, lang) + (es
    ? `. Un diseño de velo inspirado en ${edition.church}.`
    : `. A veil concept inspired by ${edition.church}.`);
  return pageMetadata(edition.href, title, description, edition.href + "/opengraph-image", lang);
}

export default async function EditionPage(props: Props) {
  const { index, edition, lang } = await getEdition(props);
  const es = lang === "es";
  const next = EDITIONS[(index + 1) % EDITIONS.length];
  const collection = es ? "Colección Viajera" : "Traveler Collection";
  const lace = es ? `Encaje color ${edition.color.toLowerCase()}` : `${edition.color} lace`;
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
          description: edition.story + " " + edition.stitch,
          image: [absoluteUrl(edition.detail), absoluteUrl(edition.portrait)],
        },
      ]} />
      <section className="studio-width edition-page">
        <nav className="studio-row" aria-label={collection}>
          <Link href="/traveler" className="studio-link">{es ? "Todos los destinos" : "All destinations"}</Link>
          <PassportLink lang={lang} />
        </nav>
        <div className="edition-spread">
          <Gallery edition={edition} />
          <div>
            <div className="edition-heading">
              <div>
                <p className="studio-kicker">Nº {edition.number} · {edition.country}</p>
                <h1 className="studio-title">{edition.city}</h1>
              </div>
              <Stamp edition={edition} lang={lang} />
            </div>
            <p className="font-heading text-2xl italic text-burgundy">{edition.church}</p>
            <p className="edition-text">{edition.story}</p>
            <div className="stitch-notes">
              <p className="studio-kicker">{edition.motif} · {lace}</p>
              <p className="text-sm leading-relaxed text-warm-gray mt-2">{edition.stitch}</p>
            </div>
            <div className="flex items-center flex-wrap gap-x-6 gap-y-3">
              <SaveButton edition={edition} />
              <PrintCard />
            </div>
            <p className="text-sm leading-relaxed text-warm-gray mt-5">
              {es ? "Este diseño sigue en desarrollo. El velo aún no está a la venta." : "Design preview only. This veil is still in development."}{" "}
              <Link href="/shop" className="underline underline-offset-4">{es ? "Ver velos disponibles" : "Shop available veils"}</Link>
            </p>
          </div>
        </div>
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
          <p>{edition.church}</p>
          <p>{edition.motif} · {lace}</p>
          <p className="keepsake-note">{es ? "Un recuerdo de este lugar" : "A memory from this place"}</p>
          <Image width={122} height={39} src="/brand/lace-by-la-luz.svg" alt="Lace by La Luz" unoptimized loading="eager" />
        </div>
      </article>
    </>
  );
}
