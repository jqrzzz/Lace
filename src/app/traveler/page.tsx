import JsonLd from "@/components/JsonLd";
import { absoluteUrl, breadcrumbs, pageMetadata } from "@/lib/seo";
import { EDITIONS } from "@/lib/traveler";
import Link from "next/link";
import { ContributeBand, DestinationGrid, PassportLink } from "@/components/traveler/Collection";

const title = "The Traveler Collection";
const description = "Explore four church-inspired lace veil designs. Save a stamp, print a keepsake or suggest a church for a future edition.";
export const metadata = pageMetadata("/traveler", title, description, "/traveler/opengraph-image");

export default function TravelerPage() {
  return (
    <>
      <JsonLd data={[breadcrumbs([[title, "/traveler"]]), {
        "@context": "https://schema.org", "@type": "CollectionPage", name: title, description,
        url: absoluteUrl("/traveler"), mainEntity: {
          "@type": "ItemList",
          itemListElement: EDITIONS.map((edition, i) => ({
            "@type": "ListItem", name: edition.city, position: i + 1, url: absoluteUrl(edition.href),
          })),
        },
      }]} />
      <section className="studio-width studio-section">
        <div className="traveler-intro">
          <p className="studio-kicker">Design preview · Series 01</p>
          <h1 className="studio-title">The Traveler <em>Collection</em></h1>
          <p>Explore four lace veil concepts inspired by church communities in Guadalajara, Manila, Nairobi and Bogotá. See the embroidery up close and collect a stamp for your passport.</p>
          <div className="flex flex-wrap justify-center gap-x-7">
            <PassportLink />
            <a className="studio-link" href="/brand/traveler-collection.pdf" download>
              Lookbook (PDF)
            </a>
            <Link className="studio-link" href="/traveler/contribute">Suggest a church</Link>
          </div>
        </div>
        <DestinationGrid heading="h2" />
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 text-sm text-warm-gray">
          <p className="flex items-center gap-2">Save your favorites on this device.</p>
          <Link className="studio-link" href="/shop">Shop available veils</Link>
        </div>
        <p className="text-xs leading-relaxed text-warm-gray mt-2">These independent concepts are still in development. Images are illustrations. No church endorsement is implied.</p>
      </section>
      <ContributeBand />
    </>
  );
}
