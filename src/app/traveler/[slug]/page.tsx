import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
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
  const title = `${edition.city} · Traveler Collection`;
  const description = `${edition.motif} in gold thread on ${edition.color.toLowerCase()} lace. A veil concept inspired by ${edition.church}.`;
  return {
    title, description,
    openGraph: { title, description, url: edition.href, images: [edition.detail] },
  };
}

export default async function EditionPage(props: Props) {
  const edition = await getEdition(props);
  const next = EDITIONS[(EDITIONS.indexOf(edition) + 1) % EDITIONS.length];
  return (
    <>
      <section className="studio-width edition-page">
        <nav className="studio-row" aria-label="Traveler">
          <Link href="/traveler" className="studio-link"><ArrowLeft /> All destinations</Link>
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
          <Link className="studio-link" href={next.href}>Next · {next.city} <ArrowRight /></Link>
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
