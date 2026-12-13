import TravelerAtlas from "@/components/traveler/TravelerAtlas";
import JsonLd from "@/components/JsonLd";
import Link from "@/components/StoreLink";
import { ContributeBand, DestinationGrid, PassportLink } from "@/components/traveler/Collection";
import { getLocale, localize } from "@/lib/i18n";
import { absoluteUrl, breadcrumbs, pageMetadata } from "@/lib/seo";
import { EDITIONS } from "@/lib/traveler";

type Props = { params: Promise<{ lang: string }>; searchParams?: Promise<Record<string, string | string[] | undefined>> };

const copy = {
  en: {
    title: "The Traveler Collection",
    description: "Find your church on the globe. Explore four embroidered symbols and matching rosette pendants on shoulder-length lace chalinas. Collect your travel stamps.",
  },
  es: {
    title: "Colección Viajera",
    description: "Busca tu iglesia en el mapa. Descubre cuatro símbolos bordados y sus dijes de roseta en chalinas de encaje a los hombros. Reúne tus sellos de viaje.",
  },
};

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  const { title, description } = copy[lang];
  return pageMetadata("/traveler", title, description, "/traveler/opengraph-image", lang);
}

export default async function TravelerPage({ params, searchParams }: Props) {
  const { church, design } = await searchParams ?? {};
  const lang = await getLocale(params);
  const es = lang === "es";
  const { title, description } = copy[lang];
  return (
    <>
      <JsonLd data={[breadcrumbs([[title, "/traveler"]], lang), {
        "@context": "https://schema.org", "@type": "CollectionPage", name: title, description,
        inLanguage: es ? "es-MX" : "en-US",
        url: absoluteUrl(localize("/traveler", lang)), mainEntity: {
          "@type": "ItemList",
          itemListElement: EDITIONS.map((edition, i) => ({
            "@type": "ListItem", name: edition.city, position: i + 1, url: absoluteUrl(localize(edition.href, lang)),
          })),
        },
      }]} />
      <TravelerAtlas key={JSON.stringify([church, design])} lang={lang} church={typeof church === "string" ? church : undefined} design={typeof design === "string" ? design : undefined} />
      <section id="series" className="studio-width studio-section scroll-mt-20">
        <div className="traveler-intro">
          <p className="studio-kicker">{es ? "Avance de diseños · Serie 01" : "Design preview · Series 01"}</p>
          <h2 className="studio-title">{es ? <>Cuatro ciudades, <em>cuatro símbolos</em></> : <>Four cities, <em>four symbols</em></>}</h2>
          <p>{es
            ? "El sol de Guadalajara, una flor de Manila, la acacia de Nairobi y los cerros de Bogotá. Descubre el bordado de cada lugar y guarda su sello en tu pasaporte."
            : "The morning sun in Guadalajara, a blossom in Manila, a Nairobi acacia and the peaks of Bogotá. See each place in stitches and keep a stamp in your passport."}</p>
          <div className="flex flex-wrap justify-center gap-x-7">
            <PassportLink lang={lang} />
            <a className="studio-link" href={es ? "/brand/coleccion-viajera.pdf" : "/brand/traveler-collection.pdf"} hrefLang={lang} download>
              {es ? "Catálogo (PDF)" : "Lookbook (PDF)"}
            </a>
            <Link className="studio-link" href="/traveler/contribute">{es ? "Sugiere una iglesia" : "Suggest a church"}</Link>
          </div>
        </div>
        <DestinationGrid lang={lang} />
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 text-sm text-warm-gray">
          <p>{es ? "Guarda tus diseños favoritos en este dispositivo." : "Save your favorites on this device."}</p>
          <Link className="studio-link" href="/shop">{es ? "Ver velos disponibles" : "Shop available veils"}</Link>
        </div>
        <p className="text-xs leading-relaxed text-warm-gray mt-2">{es
          ? "Estos diseños son propuestas independientes en desarrollo. Las imágenes son ilustrativas y no implican el aval de ninguna iglesia."
          : "These independent concepts are still in development. Images are illustrations. No church endorsement is implied."}</p>
      </section>
      <ContributeBand lang={lang} />
    </>
  );
}
