"use client";

import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import { EDITIONS, localizeEdition } from "@/lib/traveler";
import { usePassport } from "@/components/traveler/Passport";
import { DestinationGrid, Stamp } from "@/components/traveler/Collection";

export default function SavedDesigns() {
  const lang = useLocale();
  const es = lang === "es";
  const saved = usePassport();
  const savedSlugs = new Set(saved.map(edition => edition.slug));
  const progress = saved.length === 0
    ? es ? "Elige un diseño y toca «Guardar» para conseguir tu primer sello." : "Choose Save on a design to collect your first stamp."
    : es
      ? `Tienes ${saved.length} de ${EDITIONS.length} sellos. Abre un diseño para imprimir su tarjeta de recuerdo.`
      : `${saved.length} of ${EDITIONS.length} stamps collected. Open a design to print its keepsake card.`;
  return (
    <section className="studio-width studio-section">
      <div className="traveler-intro">
        <p className="studio-kicker">{es ? "Colección Viajera" : "Traveler Collection"}</p>
        <h1 className="studio-title">{es ? <>Mi <em>pasaporte</em></> : <>My <em>passport</em></>}</h1>
        <p aria-live="polite">
          {progress}{" "}{es ? "Tus favoritos se guardan solo en este navegador y dispositivo." : "Favorites stay in this browser on this device."}
        </p>
        <div className="passport-stamps">
          {EDITIONS.map(item => {
            const edition = localizeEdition(item, lang);
            const collected = savedSlugs.has(edition.slug);
            const status = es
              ? collected ? "sello guardado" : "sello por conseguir"
              : collected ? "stamp collected" : "stamp not collected";
            return (
              <Link href={edition.href} key={edition.slug} aria-label={`${edition.city} · ${status}`}>
                {collected ? <Stamp edition={edition} lang={lang} /> : <span>{edition.number}</span>}
                {edition.city}
              </Link>
            );
          })}
        </div>
        <Link href="/traveler" className="studio-link">{es ? "Ver todos los destinos" : "Explore all destinations"}</Link>
      </div>
      {saved.length > 0 && <DestinationGrid lang={lang} heading="h2" items={saved} />}
    </section>
  );
}
