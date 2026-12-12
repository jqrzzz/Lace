"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EDITIONS } from "@/lib/traveler";
import { usePassport } from "@/components/traveler/Passport";
import { DestinationGrid, Stamp } from "@/components/traveler/Collection";

export default function SavedDesigns() {
  const saved = usePassport();
  return (
    <section className="studio-width studio-section">
      <div className="traveler-intro">
        <p className="studio-kicker">Traveler Collection</p>
        <h1 className="studio-title">My <em>passport</em></h1>
        <p aria-live="polite">
          {saved.length === 0
            ? "Tap the heart on a design to collect your first stamp."
            : `${saved.length} of ${EDITIONS.length} stamps collected. Open a design to print its keepsake card.`}
          {" "}Favorites stay in this browser on this device.
        </p>
        <div className="passport-stamps">
          {EDITIONS.map(edition => (
            <Link href={edition.href} key={edition.slug}>
              {saved.includes(edition) ? <Stamp edition={edition} /> : <span>{edition.number}</span>}
              {edition.city}
            </Link>
          ))}
        </div>
        <Link href="/traveler" className="studio-link">Explore all destinations <ArrowRight /></Link>
      </div>
      {saved.length > 0 && <DestinationGrid items={saved} />}
    </section>
  );
}
