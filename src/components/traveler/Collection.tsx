import Image from "next/image";
import Link from "next/link";
import { EDITIONS, type Edition } from "@/lib/traveler";
import { SaveButton } from "./Passport";

export function Stamp({ edition }: { edition: Edition }) {
  return <Image className="edition-stamp" width={110} height={110} unoptimized src={`/brand/${edition.slug}.svg`} alt={`${edition.city} · ${edition.motif} stamp`} />;
}

export function DestinationGrid({ compact = false, items = EDITIONS, heading = "h3" }: { compact?: boolean; items?: Edition[]; heading?: "h2" | "h3" }) {
  const Heading = heading;
  return (
    <div className={`destination-grid ${compact ? "compact" : ""}`}>
      {items.map(edition => (
        <article key={edition.slug} className="destination">
          <Link href={edition.href}>
            <div className="destination-image">
              <Image src={edition.detail} unoptimized width={758} height={502}
                alt={`${edition.motif} in gold on ${edition.color.toLowerCase()} lace`} />
            </div>
            <div className="destination-info">
              {!compact && <Stamp edition={edition} />}
              <div>
                <p className="studio-kicker">Nº {edition.number} <span>·</span> {edition.country}</p>
                <Heading>{edition.city}</Heading>
                <p className="text-warm-gray text-sm">{edition.motif} · {edition.color}</p>
              </div>
            </div>
          </Link>
          <SaveButton edition={edition} compact />
        </article>
      ))}
    </div>
  );
}

export function ContributeBand() {
  return (
    <section className="travel-band">
      <div className="studio-width">
        <div className="travel-memories" aria-hidden="true">
          {[EDITIONS[2], EDITIONS[1]].filter(Boolean).map(edition => (
            <div className="travel-photo" key={edition.slug}>
              <Image className="travel-scene" width={390} height={313} src={edition.portrait} alt="" unoptimized />
              <span>{edition.city}</span>
            </div>
          ))}
          <Stamp edition={EDITIONS[1] ?? EDITIONS[0]} />
        </div>
        <div className="travel-invite">
          <p className="studio-kicker">Traveling contributors</p>
          <h2>Which church should we visit <em>next?</em></h2>
          <p className="max-w-xl text-warm-gray leading-relaxed">
            Tell us about a church you know. A flower in the courtyard or the outline
            of a window could become the next detail we stitch.
          </p>
          <Link className="studio-button" href="/traveler/contribute">Share a story or idea</Link>
        </div>
      </div>
    </section>
  );
}

export function PassportLink() {
  return <Link className="studio-link" href="/traveler/passport">My passport</Link>;
}
