"use client";

import Image from "next/image";
import { useState } from "react";
import Link from "@/components/StoreLink";
import type { Locale } from "@/lib/i18n";
import { TRAVELER_PRICE } from "@/lib/collections";
import { EDITIONS, localizeEdition, type Edition } from "@/lib/traveler";
import { countryName, designs, images, photoTour, places, resolveStudy, studyQuery, type Place } from "@/lib/atlas";
import source from "@/lib/atlas/source.json";
import AtlasGlobe from "./AtlasGlobe";
import ChurchFinder from "./ChurchFinder";
import HemStudy from "./HemStudy";
import { finishes } from "./Pendant";
import s from "./Atlas.module.css";

export default function TravelerAtlas({ lang, church, design }: {lang: Locale; church?: string; design?: string}) {
  const es = lang === "es";
  const [{place, motif}, setStudy] = useState(() => resolveStudy({church, design}));
  const [copy, setCopy] = useState("");
  const [tourIndex, setTour] = useState(() => {
    const first = images.has(place.id) ? place.id : "mx-guadalajara-hermosa-provincia";
    return Math.max(0, photoTour.findIndex(p => p.id === first));
  });
  const edition = localizeEdition(motif, lang);
  const query = studyQuery(place, motif);
  const imagePlace = photoTour[tourIndex];
  const photo = images.get(imagePlace.id)!;
  const isOriginal = place.edition === motif.slug;

  function select(next: Place, pattern?: Edition) {
    const chosen = pattern ?? EDITIONS.find(item => item.slug === next.edition) ?? motif;
    setStudy({place: next, motif: chosen});
    if (images.has(next.id)) setTour(photoTour.findIndex(p => p.id === next.id));
    setCopy("");
    // Retain the shopper's selection through reloads, language changes and Back.
    const url = new URL(window.location.href);
    url.search = studyQuery(next, chosen);
    window.history.replaceState(null, "", url);
  }

  async function copyDesign() {
    const url = new URL(window.location.pathname, window.location.origin);
    url.search = query;
    url.hash = "stitch";
    try {
      await navigator.clipboard.writeText(url.href);
      setCopy(es ? "Enlace copiado" : "Link copied");
    } catch {
      setCopy(url.href);
    }
  }

  return (
    <>
      <section id="atlas" className={s.atlas} aria-labelledby="atlas-title">
        <div className={s.world}>
          <div className={s.intro}>
            <p className={s.eyebrow}>{es ? "Atlas de iglesias · Serie 01" : "Church atlas · Series 01"}</p>
            <h1 id="atlas-title">{es ? <>Colección <em>Viajera</em></> : <>The Traveler <em>Collection</em></>}</h1>
            <p>{es
              ? "Encuentra tu iglesia en el globo. Elige un símbolo que te recuerde ese lugar y explora el bordado de cerca."
              : "Find your church on the globe. Choose a symbol that reminds you of that place and see the stitches up close."}</p>
            <div className={s.actions}>
              <ChurchFinder lang={lang} onChoose={select} />
              <a className={s.lightLink} href="#series">{es ? "Ver los cuatro diseños" : "See all four designs"}</a>
            </div>
          </div>
          <div className={s.map}>
            <AtlasGlobe points={places} selectedId={place.id} es={es}
              onSelect={id => select(places.find(p => p.id === id) ?? place)} />
            <p>{es ? "Gira el globo y toca un punto" : "Drag to turn the globe · Select a point"}</p>
          </div>
          <div className={s.focus}>
            <div role="status" className={s.locator}>
              <p className={s.label}>{place.edition ? es ? "Diseño de la serie" : "Series design" : es ? "Iglesia del directorio" : "Church listing"}</p>
              <p className={s.place}>{place.name}</p>
              <span>{place.region && place.region !== place.city && place.region !== countryName(place.code, lang) ? place.region + " · " : ""}{countryName(place.code, lang)}</span>
            </div>
            <a href="#stitch" className={s.lightLink}>{es ? "Ver bordados" : "Explore the embroidery"}</a>
          </div>
        </div>
        <nav className={s.route} aria-label={es ? "Ciudades de la colección" : "Collection cities"}>
          {designs.map((city, i) => <button key={city.id} onClick={() => select(city)}
            aria-pressed={place.id === city.id}>
            <small>{EDITIONS[i].number}</small> {city.name}
          </button>)}
        </nav>
      </section>
      <section className={s.studio} id="stitch" aria-labelledby="on-lace">
        <div className={s.sample}>
          <HemStudy key={place.id} slug={motif.slug} lang={lang} />
        </div>
        <div className={s.choices}>
          <p className="studio-kicker">{es ? "Tu idea para una chalina" : "Your chalina design"}</p>
          <h2 id="on-lace">{place.city} <em>{es ? "en encaje" : "in lace"}</em></h2>
          <ChurchFinder lang={lang} onChoose={select} compact />
          <p>{es ? "Elige el bordado que mejor representa este lugar para ti." : "Which of these four embroidered symbols brings this place to mind?"}</p>
          <div className={s.motifs} role="group" aria-label={es ? "Símbolo y tono" : "Symbol and shade"}>
            {EDITIONS.map(item => {
              const local = localizeEdition(item, lang);
              return <button key={item.slug} aria-pressed={item.slug === motif.slug} onClick={() => select(place, item)}>
                <Image src={item.detail} width={84} height={56} alt="" />
                <span>{local.motif}<small>{local.color}</small></span>
              </button>;
            })}
          </div>
          <div className={s.pair} aria-live="polite">
            <Image key={edition.finish} alt="" src={`/images/pendant/${edition.finish}.webp`} width={110} height={110} unoptimized />
            <div>
              <h3>{es ? "Dije" : "Pendant"} · {finishes[edition.finish][lang]}</h3>
              <p>{es
                ? "La roseta grabada en un dije de 19 mm, cosido al ras sobre la orilla del encaje."
                : "A 19 mm disc engraved with our rosette sits flush with the scalloped edge."}</p>
            </div>
          </div>
          <div className={s.estimate}>
            <strong>{es ? "Precio estimado" : "Estimated price"} · ${TRAVELER_PRICE} USD</strong>
            <p>{es
              ? "El cálculo incluye el encaje, el bordado, el acabado a mano y un segundo velo para regalar. Es una propuesta ilustrada, aún sin venta."
              : "The estimate includes lace, embroidery, hand finishing and a second veil to give. This illustrated concept is still in development."}</p>
          </div>
          <div className={s.actions}>
            {isOriginal
              ? <Link href={edition.href} className="studio-button">{es ? "Ver esta edición" : "View this edition"}</Link>
              : <Link href={"/traveler/contribute?" + query} className="studio-button">{es ? "Proponer este diseño" : "Suggest this design"}</Link>}
            <Link className="studio-link" href={"/design?" + query}>{es ? "Combinar acabados" : "Try the finishes"}</Link>
            <button className="studio-link" onClick={copyDesign}>{es ? "Copiar enlace" : "Copy design link"}</button>
          </div>
          <div role="status" className={s.copy}>{copy.startsWith("https:") || copy.startsWith("http:")
            ? <input aria-label={es ? "Enlace para copiar" : "Link to copy"} value={copy} readOnly onFocus={event => event.currentTarget.select()} /> : copy}</div>
        </div>
      </section>
      <section className={s.photographs} id="photographs" aria-labelledby="tour-title">
        <div className={s.tour}>
          <div>
            <p className="studio-kicker">{es ? "Álbum de iglesias" : "Church photographs"} · {String(tourIndex + 1).padStart(2, "0")} / {photoTour.length}</p>
            <h2 id="tour-title" aria-live="polite">{imagePlace.name}</h2>
            <p>{countryName(imagePlace.code, lang)}</p>
            <div className={s.actions}>
              <button onClick={() => setTour((tourIndex + photoTour.length - 1) % photoTour.length)}>{es ? "Foto anterior" : "Previous photo"}</button>
              <button onClick={() => setTour((tourIndex + 1) % photoTour.length)}>{es ? "Foto siguiente" : "Next photo"}</button>
            </div>
            <a href="#stitch" className="studio-link" onClick={() => select(imagePlace)}>
              {es ? "Elegir un símbolo para esta ciudad" : "Choose a symbol for this city"}
            </a>
          </div>
          <figure>
            <Image key={photo.id} src={photo.src} width={photo.width} height={photo.height} unoptimized
              alt={es ? photo.alt : "Church exterior in " + imagePlace.name} />
            <figcaption><a href={photo.source}>{photo.author}{photo.year && " · " + photo.year}</a> · <a href={photo.licenseUrl}>{photo.license === "Dominio público" && !es ? "Public domain" : photo.license}</a></figcaption>
          </figure>
        </div>
        <div className={s.credit}>
          <p>{es
            ? <>El mapa incluye {source.churches.toLocaleString("es-MX")} iglesias de {source.countries} países y territorios del directorio independiente <a href="https://lldm.vercel.app/">Mi Iglesia</a>. Las ubicaciones son aproximadas. Los cuatro diseños de la serie se muestran por separado y no implican el aval de las iglesias.</>
            : <>The map includes {source.churches.toLocaleString("en-US")} churches across {source.countries} countries and territories from the independent <a href="https://lldm.vercel.app/">Mi Iglesia</a> directory. Locations are approximate. The four design cities appear separately and imply no church endorsement.</>}</p>
          <p>
            <a href={"https://github.com/jqrzzz/lldm/tree/" + source.revision + "/lib/directory-data"}>{es ? "Fuentes del directorio" : "Directory sources"}</a>
            {" · "}© <a href="https://www.openstreetmap.org/copyright">{es ? "Colaboradores de OpenStreetMap" : "OpenStreetMap contributors"}</a>
            {" · "}<a href="https://www.naturalearthdata.com/">Natural Earth</a>
          </p>
          <details id="credits">
            <summary>{es ? "Créditos de fotografías" : "Photo credits"}</summary>
            <ul>{photoTour.map(item => {
              const image = images.get(item.id)!;
              return <li key={item.id}><a href={image.source}>{item.name} · {image.author} {image.year}</a> · <a href={image.licenseUrl}>{image.license === "Dominio público" && !es ? "Public domain" : image.license}</a></li>;
            })}</ul>
          </details>
        </div>
      </section>
    </>
  );
}
