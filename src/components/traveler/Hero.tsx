"use client";

import Image from "next/image";
import s from "./Campaign.module.css";
import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import { useEffect, useRef, useState } from "react";
import { EDITIONS, localizeEdition } from "@/lib/traveler";

const INTERVAL = 10500;
const slides = ["/images/craft/light.webp", ...EDITIONS.map(item => item.slug === "guadalajara" ? "/images/traveler/cover.webp" : item.portrait), "/images/story/inheritance.webp"];
const memories = {
  guadalajara: {
    en: "A sun in gold thread for Guadalajara. Discover our lace veils for prayer, or find your church and try its city on a chalina.",
    es: "Un sol en hilo dorado para Guadalajara. Conoce nuestros velos para la oración o busca tu iglesia y prueba el nombre de tu ciudad en una chalina.",
  },
  manila: {
    en: "A single sampaguita blossom, like the ones in Manila’s jasmine garlands. See how it sits between two scallops of dusty rose lace.",
    es: "Una flor de sampaguita, como las de las guirnaldas de Manila. Mira cómo queda entre dos ondas de encaje rosa antiguo.",
  },
  nairobi: {
    en: "An acacia spreads its branches across olive lace. A little shade, a little shelter, a sign of welcome from Nairobi.",
    es: "Una acacia extiende sus ramas sobre encaje verde olivo. Un poco de sombra, un refugio, una bienvenida desde Nairobi.",
  },
  bogota: {
    en: "For anyone who finds her way home by the mountains, three golden peaks trace the skyline of Bogotá on periwinkle lace.",
    es: "Para quienes vuelven a casa guiándose por las montañas, tres cumbres doradas dibujan el horizonte de Bogotá sobre encaje azul lavanda.",
  },
};

export default function Hero() {
  const [index, setIndex] = useState(0);
  const [coverReady, setCoverReady] = useState(false);
  const [playing, setPlaying] = useState(true);
  const hero = useRef<HTMLElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const lang = useLocale();
  const es = lang === "es";
  const opening = index === 0;
  const edition = EDITIONS[index - 1] ? localizeEdition(EDITIONS[index - 1], lang) : null;
  const alt = opening
    ? es ? "Ilustración de una mujer en oración con un velo iluminado por el sol" : "Illustration of a woman in prayer, sunlight filtering through her veil"
    : edition
    ? es ? `Diseño de ${edition.city} en encaje color ${edition.color.toLowerCase()}` : `${edition.city} concept in ${edition.color.toLowerCase()} lace`
    : es ? "Ilustración de una madre ajustando el velo de su hija" : "Illustration of a mother adjusting her daughter’s lace veil";

  function step(delta: number) {
    setPlaying(false);
    setIndex((i) => (i + delta + slides.length) % slides.length);
  }

  useEffect(() => {
    const el = hero.current;
    if (!el || !playing) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let timer: number | undefined;
    function schedule() {
      window.clearInterval(timer);
      if (!visible || document.hidden || reduced.matches) return;
      timer = window.setInterval(() => setIndex(i => (i + 1) % slides.length), INTERVAL);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.35;
      schedule();
    }, { threshold: [0.35] });
    observer.observe(el);
    reduced.addEventListener("change", schedule);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
      reduced.removeEventListener("change", schedule);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [playing]);

  return (
    <section ref={hero} className={"traveler-hero " + s.stage} data-opening={opening} data-playing={playing} aria-label={es ? "Velos e historias" : "Veils and stories"} aria-roledescription={es ? "carrusel" : "carousel"}
      onFocus={e => { if (e.target.matches(":focus-visible")) setPlaying(false); }}
      onKeyDown={event => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          step(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
      onTouchStart={event => {
        const touch = event.touches[0];
        touchStart.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
      }}
      onTouchEnd={event => {
        if (!touchStart.current) return;
        const touch = event.changedTouches[0];
        const dx = touchStart.current.x - touch.clientX;
        const dy = touchStart.current.y - touch.clientY;
        if (Math.abs(dx) > Math.max(60, Math.abs(dy) * 1.4)) step(Math.sign(dx));
        touchStart.current = null;
      }}
    >
      <div className="campaign-image">
        {slides.map((src, i) => (i === 0 || coverReady || i === index) && (
          <Image key={src} src={src} className={i === 0 ? s.light : i === 1 ? "sun-cover" : i === slides.length - 1 ? "family-cover" : undefined}
            alt={i === index ? alt : ""}
            aria-hidden={i !== index}
            fill unoptimized onLoad={i === 0 ? () => setCoverReady(true) : undefined}
            onError={i === 0 ? () => setCoverReady(true) : undefined} fetchPriority={i === 0 ? "high" : "low"} loading="eager" />
        ))}
        {opening && <div aria-hidden="true" className={s.motes}>
          {Array.from({ length: 24 }, (_, n) => <i key={n} style={{ left: (n * 41 % 98) + "%", top: (n * 29 % 90) + "%",
            animationDelay: -(n * 3.4 % 9) + "s", animationDuration: (n % 6 + 6) + "s" }} />)}
        </div>}
      </div>
      <div className="campaign-inner">
        <div className="campaign-copy">
          <div className="studio-kicker">{opening
            ? es ? "Velos de encaje · Guadalajara" : "Lace veils · Guadalajara"
            : edition
            ? es ? "Colección Viajera · Avance" : "Traveler Collection · Preview"
            : es ? "Encaje de Bali · Guadalajara" : "Bali lace · Guadalajara"}</div>
          <h1 key={index}>{opening
            ? es ? <>La luz <br /><em>entre encajes</em></> : <>Where light <br /><em>meets lace</em></>
            : !edition
            ? es ? <>Un velo <br /><em>para ella</em></> : <>A veil of <br /><em>her own</em></>
            : index === 1
              ? es ? <>Un lugar en <br /><em>cada puntada</em></> : <>A place in <br /><em>every stitch</em></>
              : <>{edition.city} <br /><em>{es ? "en encaje" : "in lace"}</em></>}</h1>
          <p>{opening
            ? es ? "Velos para la oración con acabados a mano en Guadalajara. Por cada velo que eliges, apartamos otro para una hermana."
              : "Church veils finished by hand in Guadalajara. For every veil you choose, we set one aside for a sister."
            : edition ? memories[edition.slug][lang]
            : es ? "En nuestra familia, colocarnos el velo antes de orar es una tradición. Por cada velo que compras, apartamos otro para una hermana."
              : "In our family, putting on a veil is part of getting ready for prayer. For every veil you choose, we set one aside for a sister."}</p>
          <div className="campaign-links">
            <Link className="studio-button" href={edition && index > 1 ? edition.href : "/shop"}>
              {edition && index > 1 ? es ? "Ver diseño" : "View design" : es ? "Ver velos" : "Shop veils"}
            </Link>
            <Link className="studio-link" href={opening ? "/lookbook" : edition ? "/traveler?church=series-" + edition.slug : "/story"}>
              {opening ? es ? "Ver el catálogo" : "View lookbook" : edition ? es ? "Explorar el globo" : "Explore the globe" : es ? "Nuestra historia" : "Our story"}
            </Link>
          </div>
        </div>
        <div className="campaign-controls">
          <button aria-label={es ? "Anterior" : "Previous destination"} onClick={() => step(-1)}>{es ? "Anterior" : "Previous"}</button>
          <div aria-hidden="true" className="campaign-progress">
            {String(index + 1).padStart(2, "0")}
            <div><span style={{ width: `${(index + 1) * 100 / slides.length}%` }} /></div>
            {String(slides.length).padStart(2, "0")}
          </div>
          <button aria-label={es ? "Siguiente" : "Next destination"} onClick={() => step(1)}>{es ? "Siguiente" : "Next"}</button>
          <button className="campaign-play" aria-label={es ? playing ? "Pausar" : "Reproducir" : playing ? "Pause slideshow" : "Play slideshow"}
            onClick={() => setPlaying(value => !value)}>
            {es ? playing ? "Pausar" : "Seguir" : playing ? "Pause" : "Play"}
          </button>
        </div>
        <div className="campaign-caption" aria-live={playing ? "off" : "polite"} aria-atomic="true">
          <Link href={opening ? "/craft" : edition?.href ?? "/founder"} onMouseEnter={() => setPlaying(false)}>
            <span key={index}>
              {opening ? <>
                <small>{es ? "Dentro del taller" : "Inside the studio"}</small>
                {es ? "Nuestro oficio" : "Our craft"}
              </> : edition ? <>
                <small>Nº {edition.number} &nbsp; / &nbsp; {edition.motif}</small>
                {edition.city}<span>, {edition.country}</span>
              </> : <>
                <small>{es ? "Carta de la fundadora" : "Founder’s letter"}</small>
                {es ? "De madre a hija" : "Mother to daughter"}
              </>}
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
