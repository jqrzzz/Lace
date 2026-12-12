import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Download, Heart } from "lucide-react";
import { ContributeBand, DestinationGrid, PassportLink } from "@/components/traveler/Collection";

const title = "The Traveler Collection";
const description = "Explore four church-inspired lace veil designs. Save a stamp, print a keepsake or suggest a church for a future edition.";
export const metadata: Metadata = {
  title, description,
  openGraph: { title, description, url: "/traveler", images: ["/images/traveler/guadalajara.webp"] },
};

export default function TravelerPage() {
  return (
    <>
      <section className="studio-width studio-section">
        <div className="traveler-intro">
          <p className="studio-kicker">Design preview · Series 01</p>
          <h1 className="studio-title">The Traveler <em>Collection</em></h1>
          <p>Four church communities, four details in gold thread. Open a design to see the embroidery up close and collect a stamp for your passport.</p>
          <div className="flex flex-wrap justify-center gap-x-7">
            <PassportLink />
            <a className="studio-link" href="/brand/traveler-collection.pdf" download>
              <Download /> Lookbook (PDF)
            </a>
            <Link className="studio-link" href="/traveler/contribute">Suggest a church <ArrowRight /></Link>
          </div>
        </div>
        <DestinationGrid />
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 text-sm text-warm-gray">
          <p className="flex items-center gap-2"><Heart size={17} /> Save your favorites on this device.</p>
          <Link className="studio-link" href="/shop">Shop available veils <ArrowRight /></Link>
        </div>
        <p className="text-xs leading-relaxed text-warm-gray mt-2">These independent concepts are still in development. Images are illustrations. No church endorsement is implied.</p>
      </section>
      <ContributeBand />
    </>
  );
}
