"use client";

import { useState } from "react";
import Link from "@/components/StoreLink";
import { designs } from "@/lib/atlas/series";
import source from "@/lib/atlas/source.json";
import type { Locale } from "@/lib/i18n";
import { EDITIONS, localizeEdition } from "@/lib/traveler";
import s from "@/components/layout/CollectionEdit.module.css";
import AtlasGlobe from "./AtlasGlobe";

export default function CityPreview({ lang }: {lang: Locale}) {
  const [id, select] = useState(designs[0].id);
  const active = designs.find(p => p.id === id) ?? designs[0];
  const edition = localizeEdition(EDITIONS.find(e => e.slug === active.edition)!, lang);
  const es = lang === "es";
  return (
    <section className={s.travel} aria-labelledby="city-title">
      <div>
        <div className={s.globe}>
          <AtlasGlobe points={designs} selectedId={id} onSelect={select} es={es} />
        </div>
        <div className={s.text}>
          <p className="studio-kicker">{es ? "Colección Viajera · Serie 01" : "Traveler Collection · Series 01"}</p>
          <h2 id="city-title">{es ? <>¿Qué lugar <em>llevarías contigo?</em></> : <>Which place <em>would you wear?</em></>}</h2>
          <div className={s.cities}>
            {designs.map(item => <button key={item.id} aria-pressed={item.id === id} onClick={() => select(item.id)}>{item.city}</button>)}
          </div>
          <p aria-live="polite"><Link href={edition.href}>{edition.motif} · {edition.color}</Link> — {es
            ? "Visita esta ciudad o busca entre las " + source.churches.toLocaleString(lang) + " iglesias del mapa para crear tu propia combinación."
            : "Visit this city or search " + source.churches.toLocaleString(lang) + " churches on the map to create your own pairing."}</p>
          <Link className="studio-button" href={"/traveler?church=" + active.id}>{es ? "Explorar el mapa" : "Explore the atlas"}</Link>
        </div>
      </div>
    </section>
  );
}
