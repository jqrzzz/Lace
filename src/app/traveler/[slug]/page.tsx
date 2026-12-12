import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import JsonLd from "@/components/JsonLd";
import { absoluteUrl, breadcrumbs, pageMetadata } from "@/lib/seo";
import { EDITIONS } from "@/lib/traveler";
import { SaveButton } from "@/components/traveler/Passport";
import { ContributeBand, PassportLink, Stamp } from "@/components/traveler/Collection";
import Gallery, { PrintCard } from "./Gallery";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return EDITIONS.map(({ slug }) => ({ slug }));
}

async function getEdition({ params }: Props) {
  const { slug } = await params;
  const design = EDITIONS.find((edition) => edition.slug === slug);
  if (!design) notFound();
  return design;
}

export async function generateMetadata(props: Props) {
  const edition = await getEdition(props);
  const title = `${edition.city} Lace Veil · Traveler Collection`;
  const description = `${edition.motif} in gold thread on ${edition.color.toLowerCase()} lace. A veil concept inspired by ${edition.church}.`;
  return pageMetadata(edition.href, title, description, edition.href + "/opengraph-image");
}

export default async function EditionPage(props: Props) {
  const edition = await getEdition(props);
  const next = EDITIONS[(EDITIONS.indexOf(edition) + 1) % EDITIONS.length];
  return (
    <>
      <JsonLd data={[
        breadcrumbs([["Traveler Collection", "/traveler"], [edition.city, edition.href]]),
        {
          "@context": "https://schema.org", "@type": "CreativeWork",
          name: edition.city + " · Traveler Collection", url: absoluteUrl(edition.href),
          creativeWorkStatus: "Design preview", creator: { "@id": absoluteUrl("/#organization") },
          isPartOf: { "@type": "CollectionPage", url: absoluteUrl("/traveler") },
          description: edition.story + " " + edition.stitch,
          image: [absoluteUrl(edition.detail), absoluteUrl(edition.portrait)],
        },
      ]} />
      <section className="studio-width edition-page">
        <nav className="studio-row" aria-label="Traveler">
          <Link href="/traveler" className="studio-link">All destinations</Link>
          <PassportLink />
        </nav>
        <div className="edition-spread">
          <Gallery edition={edition} />
          <div>
            <div className="edition-heading">
              <div>
                <p className="studio-kicker">Nº {edition.number} · {edition.country}</p>
                <h1 className="studio-title">{edition.city}</h1>
              </div>
              <Stamp edition={edition} />
            </div>
            <p className="font-heading text-2xl italic text-burgundy">{edition.church}</p>
            <p className="edition-text">{edition.story}</p>
            <div className="stitch-notes">
              <p className="studio-kicker">{edition.motif} · {edition.color} lace</p>
              <p className="text-sm leading-relaxed text-warm-gray mt-2">{edition.stitch}</p>
            </div>
            <div className="flex items-center flex-wrap gap-x-6 gap-y-3">
              <SaveButton edition={edition} />
              <PrintCard />
            </div>
            <p className="text-sm leading-relaxed text-warm-gray mt-5">Design preview only. This veil is still in development.{" "}
              <Link href="/shop" className="underline underline-offset-4">Shop available veils</Link>
            </p>
          </div>
        </div>
        <div className="studio-row mt-12">
          <Link className="studio-link" href={`/journey#${edition.communityId}`}>View sample giving story</Link>
          <Link className="studio-link" href={next.href}>Next · {next.city}</Link>
        </div>
      </section>
      <ContributeBand />
      <article className="keepsake">
        <Image src={edition.detail} width={758} height={502} alt="" unoptimized loading="eager" />
        <div>
          <Stamp edition={edition} />
          <p className="studio-kicker">Traveler Collection · Nº {edition.number}</p>
          <h2>{edition.city}, {edition.country}</h2>
          <p>{edition.church}</p>
          <p>{edition.motif} · {edition.color} lace</p>
          <p className="keepsake-note">A memory from this place</p>
          <Image width={122} height={39} src="/brand/lace-by-la-luz.svg" alt="Lace by La Luz" unoptimized loading="eager" />
        </div>
      </article>
    </>
  );
}
