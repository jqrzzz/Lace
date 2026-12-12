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

type Props = { lang: Locale; city: string; initial: Edition["slug"] };
const views = ["hem", "city", "rosette", "drape"] as const;
const viewNames = {
  en: { hem: "Full hem", city: "Lettering", rosette: "Pendant", drape: "Drape" },
  es: { hem: "Dobladillo", city: "Letras", rosette: "Dije", drape: "Caída" },
};

export default function DesignStudio({ lang, city, initial }: Props) {
  const es = lang === "es";
  const stage = useId();
  const [slug, setSlug] = useState(initial);
  const [thread, setThread] = useState<Thread>("gold");
  const [finish, setFinish] = useState<Finish>();
  const [name, setName] = useState(city);
  const [note, setNote] = useState("");
  const [view, setView] = useState<typeof views[number]>("hem");
  const options = EDITIONS.map(item => localizeEdition(item, lang));
  const edition = options.find(item => item.slug === slug)!;
  const metal = finish ?? edition.finish;
  const metalLabel = es ? "Acabado del dije" : "Pendant finish";
  const embroidery = { thread, name, note };
  const series = es ? "Colección Viajera" : "Traveler Collection";
  const fabricLabel = es ? "Encaje y motivo" : "Lace and motif";
  const threadLabel = es ? "Hilo metálico" : "Metallic thread";
  const title = name.trim() || edition.motif;
  const swatch = threads[thread];

  function reset() {
    setSlug(initial);
    setThread("gold");
    setFinish(undefined);
    setName(city);
    setNote("");
    setView("hem");
  }

  return (
    <>
      <section className={`studio-width ${s.studio}`} aria-labelledby="design-heading">
        <header className={s.heading}>
          <p className="studio-kicker">{series}</p>
          <h1 id="design-heading">{es ? <>Diseña una <em>chalina</em></> : <>Design a <em>chalina</em></>}</h1>
          <p>{es ? "Elige un encaje para tu chalina corta. Combina el dije y el bordado con un nombre que quieras llevar contigo."
            : "Start with the lace of a short chalina. Pair the pendant and embroidery with a name you’d like to carry with you."}</p>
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
                : <HemArt finish={metal} slug={slug} lang={lang} detail={view} embroidery={embroidery} />}
            </div>
            {view === "drape"
              ? <span className={s.reference}>{es ? "Muestra sin personalizar" : "Unpersonalized sample"}</span>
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
                <button key={item.slug} type="button" aria-pressed={item.slug === slug}
                  onClick={() => { setSlug(item.slug); setFinish(undefined); if (view === "city") setView("hem"); }}>
                  <Image alt="" width={110} height={68} src={item.detail} unoptimized />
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
                    onClick={() => { setThread(key); setView("hem"); }}>
                    <span className={s.spool} aria-hidden="true"
                      style={{ backgroundImage: `linear-gradient(97deg, ${edge}, ${mid} 19%, ${high} 39%, ${mid} 59%, ${edge} 87%, ${mid})` }} />
                    {threads[key][lang]}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend><span>04</span>{es ? "Tu inscripción" : "Your inscription"}</legend>
            <div className={s.fields}>
              <label>
                {es ? "Nombre o lugar" : "Name or place"}
                <input type="text" value={name} maxLength={54} autoComplete="off" spellCheck={false}
                  placeholder={city} onChange={event => { setName(event.target.value); setView("city"); }} />
              </label>
              <label>
                {es ? "Iniciales o fecha" : "Initials or date"}
                <input type="text" value={note} maxLength={14} autoComplete="off" spellCheck={false}
                  placeholder={es ? "Opcional" : "Optional"} onChange={event => { setNote(event.target.value); setView("city"); }} />
              </label>
            </div>
          </fieldset>

          <div className={s.actions}>
            <button type="button" className="studio-button" onClick={() => window.print()}>
              {es ? "Imprimir o guardar en PDF" : "Print card or save as PDF"}
            </button>
            <button type="button" className="studio-link" onClick={reset}>{es ? "Restablecer" : "Reset"}</button>
          </div>
          <p className={s.notice}>
            {es ? "Esta ilustración aún no está a la venta. Tu texto se queda en esta página. Guarda la tarjeta antes de salir."
              : "This illustrated design isn’t available to order. Your text stays on this page. Save your card before leaving."}
          </p>
          <Link className="studio-link" href="/traveler#atlas">{es ? "Buscar una iglesia en el mapa" : "Find a church on the globe"}</Link>
        </div>
      </section>

      <article className={s.paper}>
        <Image src="/brand/lace-by-la-luz.svg" alt="Lace by La Luz" width={152} height={48} unoptimized loading="eager" />
        <p>{series} · {edition.number}</p>
        <HemArt finish={metal} slug={slug} lang={lang} embroidery={embroidery} />
        <h2 data-long={title.length > 22}>{title}</h2>
        {note.trim() && <p>{note.trim()}</p>}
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
