"use client";

import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "@/components/StoreLink";
import type { Locale } from "@/lib/i18n";
import { countries, countryName, findChurches, images, type Place } from "@/lib/atlas";
import s from "./Atlas.module.css";

export default function ChurchFinder({ lang, onChoose, compact = false }: {
  lang: Locale; onChoose: (place: Place) => void; compact?: boolean;
}) {
  const es = lang === "es";
  const ref = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [opened, setOpened] = useState(false);
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("");
  const [photo, setPhoto] = useState(false);
  const [limit, setLimit] = useState(24);
  const options = useMemo(() => [...countries].sort((a, b) => countryName(a, lang).localeCompare(countryName(b, lang), lang)), [lang]);
  const results = useMemo(() => opened ? findChurches(query, country, photo) : [], [opened, query, country, photo]);
  const list = useRef<HTMLDivElement>(null);
  function reset() {
    setLimit(24);
    if (list.current) list.current.scrollTop = 0;
  }

  return (
    <>
      <button type="button" aria-haspopup="dialog" className={compact ? s.swap : s.find}
        onClick={() => { setOpened(true); ref.current?.showModal(); input.current?.focus(); }}>
        {compact ? es ? "Cambiar iglesia" : "Change church" : es ? "Busca tu iglesia" : "Find your church"}
      </button>
      <dialog className={s.dialog} ref={ref} aria-label={es ? "Directorio de iglesias" : "Church directory"}
        onClick={event => { if (event.target === ref.current) ref.current?.close(); }}>
        <div className={s.directory}>
          <div className={s.top}>
            <h2>{es ? "Busca tu iglesia" : "Find your church"}</h2>
            <button onClick={() => ref.current?.close()}>{es ? "Cerrar" : "Close"}</button>
          </div>
          <div className={s.filters}>
            <input ref={input} type="search" value={query} autoComplete="off"
              aria-label={es ? "Iglesia o ciudad" : "Church or city"} placeholder={es ? "Iglesia, ciudad o región" : "Church, city or region"}
              onChange={event => { setQuery(event.target.value); reset(); }} />
            <select aria-label={es ? "País" : "Country"} value={country}
              onChange={event => { setCountry(event.target.value); reset(); }}>
              <option value="">{es ? "Todos los países" : "All countries"}</option>
              {options.map(code => <option key={code} value={code}>{countryName(code, lang)}</option>)}
            </select>
          </div>
          <div className={s.summary}>
            <label><input type="checkbox" checked={photo} onChange={event => { setPhoto(event.target.checked); reset(); }} />{es ? "Solo con foto" : "With a photo"}</label>
            <span role="status">{results.length.toLocaleString(lang)} {es ? "en el directorio" : "in directory"}</span>
          </div>
          <div ref={list} className={s.results}>
            {results.slice(0, limit).map(item => {
              const picture = images.get(item.id);
              return (
                <button key={item.id} onClick={() => { ref.current?.close(); onChoose(item); }}>
                  <span>{item.name}<small>{[item.region, countryName(item.code, lang)].filter((x, i, parts) => x && parts.indexOf(x) === i && x !== item.city).join(" · ")}</small></span>
                  {picture && <Image src={picture.src} unoptimized width={66} height={46} alt="" loading="lazy" />}
                </button>
              );
            })}
            {results.length > limit && <button onClick={() => setLimit(limit + 24)}>{es ? "Ver más iglesias" : "Show more churches"}</button>}
            {opened && !results.length && <p>{es ? "No encontramos esa iglesia. Prueba con la ciudad o amplía la búsqueda." : "No church found. Try the city name or broaden your search."}</p>}
          </div>
          <footer>
            <Link href="/traveler/contribute" onClick={() => ref.current?.close()}>{es ? "¿Falta tu iglesia? Sugiérela" : "Missing a church? Suggest it"}</Link>
            <a href="#credits" onClick={() => {
              ref.current?.close();
              document.getElementById("credits")?.setAttribute("open", "");
            }}>{es ? "Créditos de fotos" : "Photo credits"}</a>
          </footer>
        </div>
      </dialog>
    </>
  );
}
