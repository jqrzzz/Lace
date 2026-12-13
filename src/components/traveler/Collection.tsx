import Image from "next/image";
import Link from "@/components/StoreLink";
import type { Locale } from "@/lib/i18n";
import { EDITIONS, embroideryAlt, localizeEdition, type Edition } from "@/lib/traveler";
import { SaveButton } from "./Passport";

type Localized = { lang: Locale };

export function Stamp({ edition, lang }: Localized & { edition: Edition }) {
  const alt = lang === "es"
    ? `Sello de ${edition.city} · ${edition.motif}`
    : `${edition.city} · ${edition.motif} stamp`;
  return <Image className="edition-stamp" width={110} height={110} unoptimized src={`/brand/${edition.slug}.svg`} alt={alt} />;
}

type GridProps = Localized & { compact?: boolean; items?: Edition[]; heading?: "h2" | "h3" };

export function DestinationGrid({ lang, compact = false, items = EDITIONS, heading = "h3" }: GridProps) {
  const Heading = heading;
  return (
    <div className={`destination-grid ${compact ? "compact" : ""}`}>
      {items.map(item => {
        const edition = localizeEdition(item, lang);
        return (
          <article key={edition.slug} className="destination">
            <Link href={edition.href}>
              <div className="destination-image">
                <div>
                  <Image width={1536} height={1024} className="w-full"
                    sizes={compact ? "(max-width: 1180px) 45vw, 24vw" : "(max-width: 720px) 90vw, 45vw"}
                    src={edition.detail} alt={embroideryAlt(edition, lang)} />
                </div>
              </div>
              <div className="destination-info">
                {!compact && <Stamp edition={edition} lang={lang} />}
                <div>
                  <p className="studio-kicker">Nº {edition.number} <span>·</span> {edition.country}</p>
                  <Heading>{edition.city}</Heading>
                  <p className="text-warm-gray text-sm">{edition.motif} · {edition.color}</p>
                </div>
              </div>
            </Link>
            <SaveButton edition={edition} compact />
          </article>
        );
      })}
    </div>
  );
}

export function ContributeBand({ lang }: Localized) {
  const es = lang === "es";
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
          <Stamp edition={localizeEdition(EDITIONS[1] ?? EDITIONS[0], lang)} lang={lang} />
        </div>
        <div className="travel-invite">
          <p className="studio-kicker">{es ? "Tu viaje, tu historia" : "Traveling contributors"}</p>
          <h2>{es
            ? <>¿Qué iglesia te gustaría que <em>visitáramos?</em></>
            : <>Which church should we visit <em>next?</em></>}</h2>
          <p className="max-w-xl text-warm-gray leading-relaxed">
            {es
              ? "Cuéntanos de una iglesia que conozcas. Una flor del patio o la silueta de una ventana podría inspirar el próximo bordado."
              : "Tell us about a church you know. A flower in the courtyard or the outline of a window could become the next detail we stitch."}
          </p>
          <Link className="studio-button" href="/traveler/contribute">
            {es ? "Comparte tu historia o idea" : "Share a story or idea"}
          </Link>
        </div>
      </div>
    </section>
  );
}

export function PassportLink({ lang }: Localized) {
  return <Link className="studio-link" href="/traveler/passport">{lang === "es" ? "Mi pasaporte" : "My passport"}</Link>;
}
