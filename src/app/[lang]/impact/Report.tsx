"use client";

import { useMemo, useRef, useState } from "react";
import AtlasGlobe from "@/components/traveler/AtlasGlobe";
import type { Locale } from "@/lib/i18n";
import type { Impact } from "@/lib/lace/impact";
import { summarize, yearOf } from "./summary";
import s from "./Impact.module.css";

const sampleCountries: Record<Locale, Record<string, string>> = {
  en: { México: "Mexico", Perú: "Peru" },
  es: { Kenya: "Kenia", "South Africa": "Sudáfrica", Philippines: "Filipinas" },
};

export default function Report({ report, lang }: { report: Impact; lang: Locale }) {
  const es = lang === "es";
  const selection = useRef<HTMLParagraphElement>(null);
  const all = es ? "Todos los años" : "All years";
  const years = useMemo(() => Array.from(new Set(report.entries.map(yearOf))).sort().reverse(), [report]);
  const [year, setYear] = useState("");
  const [selected, choose] = useState("");
  const { total, places } = useMemo(() => summarize(report.entries, year), [report, year]);
  const city = places.find(place => place.id === selected) ?? places[0];
  const locale = es ? "es-MX" : "en-US";
  const date = new Intl.DateTimeFormat(locale, { month: "short", year: "numeric", timeZone: "UTC" });
  const count = new Intl.NumberFormat(locale);
  const unit = (n: number) => n === 1 ? es ? "velo" : "veil" : es ? "velos" : "veils";
  function country(name: string) {
    return report.demo ? sampleCountries[lang][name] ?? name : name;
  }

  return (
    <div data-nosnippet={report.demo ? "" : undefined}>
      {report.demo && <p className={s.example}>{es
        ? "Informe de ejemplo · Las ciudades y cifras son ilustrativas. No representan entregas verificadas."
        : "Sample report · These cities and numbers are illustrative. They do not represent verified deliveries."}</p>}
      <section className={s.stage} aria-label={es ? "Entregas por ciudad" : "Deliveries by city"}>
        <div className={s.numbers}>
          <label>{es ? "Periodo" : "Period"}
            <select value={year} onChange={e => { setYear(e.target.value); choose(""); }}>
              <option value="">{all}</option>
              {years.map(y => <option key={y}>{y}</option>)}
            </select>
          </label>
          <div aria-live="polite" aria-atomic="true">
            <h2><em>{count.format(total)}</em> {unit(total)}</h2>
            <p>{es ? "en" : "across"} {places.length} {places.length === 1 ? es ? "ciudad" : "city" : es ? "ciudades" : "cities"}</p>
            <p ref={selection} tabIndex={-1} className={s.selection}>{city.city}, {country(city.country)} <span>· {count.format(city.quantity)} {unit(city.quantity)}</span></p>
          </div>
          <p>{es ? "Gira el globo o elige una ciudad en la tabla." : "Turn the globe or select a city in the table."}</p>
        </div>
        <div className={s.globe}>
          <AtlasGlobe points={places} selectedId={city.id} onSelect={choose} es={es} />
        </div>
      </section>
      <section className={s.ledger}>
        <div className={s.heading}>
          <h2>{year || all} · {count.format(total)} {unit(total)}</h2>
          <button className="studio-link" onClick={() => window.print()}>{es ? "Imprimir informe" : "Print report"}</button>
        </div>
        <table>
          <thead><tr>
            <th scope="col">{es ? "Ciudad" : "City"}</th>
            <th scope="col">{es ? "Entrega" : "Delivery"}</th>
            <th scope="col">{es ? "Velos" : "Veils"}</th>
          </tr></thead>
          <tbody>{places.map(place => (
            <tr key={place.id} data-active={city.id === place.id}>
              <th scope="row">
                <button aria-pressed={city.id === place.id} onClick={() => {
                  choose(place.id);
                  selection.current?.focus({ preventScroll: true });
                  selection.current?.scrollIntoView({block:"center"});
                }}>
                  {place.city}<span>{country(place.country)}</span>
                </button>
              </th>
              <td>{place.months.map(m => date.format(new Date(m + "-01T00:00:00Z"))).join(", ")}</td>
              <td>{count.format(place.quantity)}</td>
            </tr>
          ))}</tbody>
        </table>
        {places.some(place => place.stories.length > 0) && (
          <section className={s.stories}>
            <h2>{es ? "Voces de la comunidad" : "Community voices"}</h2>
            <p>{es ? "Compartidas con permiso" : "Shared with permission"}</p>
            {places.flatMap(place => place.stories.map(story => (
              <figure key={place.id + story}><blockquote>{story}</blockquote>
                <figcaption>{place.city}, {country(place.country)}</figcaption>
              </figure>
            )))}
          </section>
        )}
      </section>
    </div>
  );
}
