"use client";

import Image from "next/image";
import { useId, useState } from "react";
import Link from "@/components/StoreLink";
import Pendant, { finishes, type Finish } from "@/components/traveler/Pendant";
import { drapePosition, HemArt } from "@/components/traveler/HemStudy";
import { threads, type Thread } from "@/components/traveler/MetalThread";
import type { Locale } from "@/lib/i18n";
import { EDITIONS, localizeEdition, type Edition } from "@/lib/traveler";
import s from "./DesignStudio.module.css";

type Props = { lang: Locale; cardCity?: string; initial: Edition["slug"] };
const views = ["hem", "motif", "rosette", "drape"] as const;
const viewNames = {
  en: { hem: "Full hem", motif: "Embroidery", rosette: "Pendant", drape: "Drape" },
  es: { hem: "Orilla", motif: "Bordado", rosette: "Dije", drape: "Caída" },
};

export default function DesignStudio({ lang, cardCity, initial }: Props) {
  const es = lang === "es";
  const stage = useId();
  const [slug, setSlug] = useState(initial);
  const [thread, setThread] = useState<Thread>("gold");
  const [finish, setFinish] = useState<Finish>();
  const [view, setView] = useState<typeof views[number]>("hem");
  const options = EDITIONS.map(item => localizeEdition(item, lang));
  const edition = options.find(item => item.slug === slug)!;
  const city = cardCity ?? edition.city;
  const metal = finish ?? edition.finish;
  const metalLabel = es ? "Acabado del dije" : "Pendant finish";
  const series = es ? "Colección Viajera" : "Traveler Collection";
  const fabricLabel = es ? "Encaje y motivo" : "Lace and motif";
  const threadLabel = es ? "Hilo metálico" : "Metallic thread";
  const swatch = threads[thread];

  function reset() {
    setSlug(initial);
    setThread("gold");
    setFinish(undefined);
    setView("hem");
  }

  return (
    <>
      <section className={`studio-width ${s.studio}`} aria-labelledby="design-heading">
        <header className={s.heading}>
          <p className="studio-kicker">{series}</p>
          <h1 id="design-heading">{es ? <>Diseña una <em>chalina</em></> : <>Design a <em>chalina</em></>}</h1>
          <p>{es ? "Elige un símbolo para tu chalina. Acércate al bordado y prueba cómo cambia la luz con cada tono de hilo y de metal."
            : "Choose a symbol for your chalina. Look closely at the stitches as you try different threads and pendant finishes."}</p>
        </header>
        <figure className={s.preview}>
          <div className={s.stage} id={stage}>
            <div key={slug} className={s.scene}
              onPointerMove={event => {
                if (event.pointerType !== "mouse") return;
                const bounds = event.currentTarget.getBoundingClientRect();
                event.currentTarget.style.setProperty("--light", `${event.clientX - bounds.left}px ${event.clientY - bounds.top}px`);
              }}>
              {view === "drape"
                ? <Image className={s.portrait} style={{ objectPosition: drapePosition[slug] }} width={1396} height={555} src={edition.portrait} unoptimized
                    alt={es ? `Caída del encaje de color ${edition.color.toLowerCase()}. Diseño de referencia sin personalizar.`
                      : `How the ${edition.color.toLowerCase()} lace falls. Original design without personalization.`} />
                : <HemArt finish={metal} slug={slug} lang={lang} detail={view} thread={thread} />}
            </div>
            {view === "drape"
              ? <span className={s.reference}>{es ? "Caída original" : "Original drape study"}</span>
              : <span key={thread + metal} className={s.glint} aria-hidden="true" />}
          </div>
          <div className={s.views} role="group" aria-label={es ? "Ver detalles" : "Inspect the design"}>
            {views.map(item => (
              <button key={item} type="button" aria-pressed={item === view} aria-controls={stage} onClick={() => setView(item)}>
                {viewNames[lang][item]}
              </button>
            ))}
          </div>
          <figcaption className={s.inspiration}>
            <span>{edition.number} / 04</span>
            <Link href={edition.href}>{es ? "Inspiración" : "Inspired by"} <em>{edition.city}</em></Link>
          </figcaption>
        </figure>

        <div className={s.choices}>
          <fieldset>
            <legend><span>01</span>{fabricLabel}</legend>
            <div className={s.swatches}>
              {options.map(item => (
                <button key={item.slug} type="button" aria-controls={stage} aria-pressed={item.slug === slug}
                  onClick={() => { setSlug(item.slug); setFinish(undefined); setView("hem"); }}>
                  <Image alt="" width={120} height={80} src={item.detail} />
                  {item.color}
                  <small>{item.motif}</small>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend><span>02</span>{metalLabel}</legend>
            <div className={s.swatches + " " + s.jewels}>
              {(Object.keys(finishes) as Finish[]).map(key => (
                <button type="button" key={key} aria-pressed={metal === key} aria-controls={stage}
                  onClick={() => { setFinish(key); setView("rosette"); }}>
                  <Pendant finish={key} />
                  {finishes[key][lang]}
                </button>
              ))}
            </div>
            <p className={s.pairing} aria-live="polite">
              {es
                ? <>Dije de 19 mm, cosido al ras por dos ojillos. Para el encaje {edition.color.toLowerCase()} sugerimos el tono {finishes[edition.finish].es.toLowerCase()}.</>
                : <>A 19 mm pendant sewn flat through two eyelets. For {edition.color.toLowerCase()} lace we suggest {finishes[edition.finish].en.toLowerCase()}.</>}
            </p>
          </fieldset>

          <fieldset>
            <legend><span>03</span>{threadLabel}</legend>
            <div className={s.swatches}>
              {(Object.keys(threads) as Thread[]).map(key => {
                const { edge, mid, high } = threads[key];
                return (
                  <button key={key} type="button" aria-pressed={key === thread}
                    aria-controls={stage} onClick={() => { setThread(key); setView("motif"); }}>
                    <span className={s.spool} aria-hidden="true"
                      style={{ backgroundImage: `linear-gradient(97deg, ${edge}, ${mid} 19%, ${high} 39%, ${mid} 59%, ${edge} 87%, ${mid})` }} />
                    {threads[key][lang]}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className={s.actions}>
            <button type="button" className="studio-button" onClick={() => window.print()}>
              {es ? "Imprimir o guardar en PDF" : "Print card or save as PDF"}
            </button>
            <button type="button" className="studio-link" onClick={reset}>{es ? "Restablecer" : "Reset"}</button>
          </div>
          <p className={s.notice}>
            {es ? "Diseño ilustrativo, aún sin venta. Guarda la tarjeta para recordar tu combinación."
              : "This design is still in development. Save a card to keep a record of your choices."}
          </p>
          <Link className="studio-link" href="/traveler#atlas">{es ? "Buscar una iglesia en el mapa" : "Find a church on the globe"}</Link>
        </div>
      </section>

      <article className={s.paper}>
        <Image src="/brand/lace-by-la-luz.svg" alt="Lace by La Luz" width={152} height={48} unoptimized loading="eager" />
        <p>{series} · {edition.number}</p>
        <HemArt finish={metal} slug={slug} lang={lang} thread={thread} />
        <h2 data-long={city.length > 22}>{city}</h2>
        <dl>
          <div><dt>{fabricLabel}</dt><dd>{edition.color} · {edition.motif}</dd></div>
          <div><dt>{metalLabel}</dt><dd>{finishes[metal][lang]} · 19 mm</dd></div>
          <div><dt>{threadLabel}</dt><dd>{swatch[lang]}</dd></div>
        </dl>
        <small>{es ? "Diseño ilustrativo · Sin venta" : "Illustrated design · Preview only"}</small>
      </article>
    </>
  );
}
