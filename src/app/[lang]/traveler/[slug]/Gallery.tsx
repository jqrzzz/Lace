"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { drapePosition, HemArt } from "@/components/traveler/HemStudy";
import { finishes } from "@/components/traveler/Pendant";
import type { Edition } from "@/lib/traveler";
import s from "./Edition.module.css";

export function PrintCard() {
  const es = useLocale() === "es";
  return <button type="button" className="studio-link" onClick={() => window.print()}>
    {es ? "Imprimir tarjeta de recuerdo" : "Print keepsake card"}
  </button>;
}

export default function Gallery({ edition }: { edition: Edition }) {
  const lang = useLocale();
  const es = lang === "es";
  const [index, setIndex] = useState(0);
  const [enlarged, setEnlarged] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const gesture = useRef<{x: number; y: number} | null>(null);
  const metal = finishes[edition.finish][lang].toLowerCase();
  const views = [
    {
      name: es ? "Caída" : "Drape",
      caption: es
        ? "Chalina de largo medio · Ilustración. El tono y el bordado pueden variar."
        : "Shoulder-length chalina · Design study. Final shades and embroidery may vary.",
    },
    {
      name: es ? "Bordado" : "Embroidery",
      caption: es
        ? `${edition.motif} · Detalle del bordado sobre encaje color ${edition.color.toLowerCase()}.`
        : `${edition.motif} · A close look at the embroidery on ${edition.color.toLowerCase()} lace.`,
    },
    {
      name: es ? "Dije" : "Pendant",
      caption: es
        ? `Nuestra roseta grabada en un dije de 19 mm en tono ${metal}. Dos puntadas lo mantienen al ras del encaje.`
        : `Our rosette engraved on a 19 mm pendant in a ${metal} finish. Two stitches keep it flat against the lace.`,
    },
  ];
  const view = views[index];

  function move(delta: number) {
    setIndex(i => (i + delta + views.length) % views.length);
  }

  function slide(full: boolean) {
    return (
      <div key={index} className={full ? s.enlarged : s.art} data-square={index === 2}
        onPointerMove={event => {
          if (index !== 2 || event.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          const x = (event.clientX - bounds.left) / bounds.width;
          const y = (event.clientY - bounds.top) / bounds.height;
          event.currentTarget.style.setProperty("--loupe", `${100 * x}% ${100 * y}%`);
        }}
        onTouchStart={event => {
          const touch = event.touches[0];
          gesture.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
        }}
        onTouchCancel={() => { gesture.current = null; }}
        onTouchEnd={event => {
          const start = gesture.current;
          gesture.current = null;
          if (!start || !event.changedTouches.length) return;
          const touch = event.changedTouches[0];
          const dx = touch.clientX - start.x;
          if (Math.abs(dx) > 52 && Math.abs(dx) > 1.5 * Math.abs(touch.clientY - start.y)) move(dx > 0 ? -1 : 1);
        }}>
        {index === 0
          ? <Image src={edition.portrait} unoptimized fill loading="eager" className={s.drape} style={{ objectPosition: drapePosition[edition.slug] }}
              alt={es ? `Chalina de ${edition.city} con el encaje sobre los hombros` : `The ${edition.city} chalina draped over the shoulders`} />
          : index === 1
            ? <HemArt slug={edition.slug} lang={lang} />
            : <Image src={`/images/pendant/${edition.finish}.webp`} unoptimized fill loading="eager" className={s.medal} alt={view.caption} />}
      </div>
    );
  }

  return (
    <figure className={s.gallery}>
      <div className={s.frame}>
        {slide(false)}
        <button className={s.enlarge} type="button" aria-label={es ? "Ampliar diseño" : "Enlarge design"} aria-haspopup="dialog"
          onClick={() => { setEnlarged(true); dialog.current?.showModal(); }}>
          {es ? "Ampliar" : "Enlarge"}
        </button>
      </div>
      <div className={s.views} role="group" aria-label={es ? "Vistas de la chalina" : "Chalina views"}>
        {views.map((option, i) => (
          <button key={option.name} type="button" aria-pressed={index === i} onClick={() => setIndex(i)}>
            <span aria-hidden="true">0{i + 1}</span>{option.name}
          </button>
        ))}
      </div>
      <figcaption className="text-xs text-warm-gray leading-relaxed" aria-live="polite">{view.caption}</figcaption>
      <dialog ref={dialog} className={s.viewer} aria-label={es ? `Galería de la chalina de ${edition.city}` : `${edition.city} design gallery`}
        onClose={() => setEnlarged(false)}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
        onKeyDown={event => {
          if (event.key === "ArrowRight") move(1);
          if (event.key === "ArrowLeft") move(-1);
        }}>
        <div>
          <button className={s.close} type="button" aria-label={es ? "Cerrar galería" : "Close gallery"} onClick={() => dialog.current?.close()}>
            {es ? "Cerrar" : "Close"}
          </button>
          {enlarged && slide(true)}
          <div className={s.turn}>
            <button type="button" aria-label={es ? "Vista anterior" : "Previous view"} onClick={() => move(-1)}>{es ? "Anterior" : "Previous"}</button>
            <p aria-live="polite">{edition.city} · {view.name}
              <span>{es
                ? `Vista previa · ${index + 1} de ${views.length}`
                : `Design preview · ${index + 1} of ${views.length}`}</span>
            </p>
            <button type="button" aria-label={es ? "Vista siguiente" : "Next view"} onClick={() => move(1)}>{es ? "Siguiente" : "Next"}</button>
          </div>
        </div>
      </dialog>
    </figure>
  );
}
