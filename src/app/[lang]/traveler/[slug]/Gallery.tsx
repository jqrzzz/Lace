"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { embroideryAlt, type Edition } from "@/lib/traveler";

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
  const dialog = useRef<HTMLDialogElement>(null);
  const views = [
    {
      name: es ? "Caída" : "Drape",
      src: edition.portrait,
      alt: es
        ? `Velo de ${edition.city} sobre la cabeza y los hombros`
        : `${edition.city} veil draped over the head and shoulders`,
    },
    {
      name: es ? "Bordado" : "Embroidery",
      src: edition.detail,
      alt: embroideryAlt(edition, lang),
    },
    {
      name: es ? "Etiqueta tejida" : "Woven label",
      src: `/brand/${edition.slug}-label.svg`,
      alt: es
        ? `Etiqueta tejida de Lace by La Luz, número ${edition.number}, ${edition.city}`
        : `Lace by La Luz woven label, number ${edition.number}, ${edition.city}`,
    },
  ];
  const view = views[index];
  const label = index === 2;
  const image = label ? edition.detail : view.src;
  const caption = label
    ? es
      ? "Propuesta de etiqueta · Una cinta color marfil cosida por dentro del dobladillo. El número identifica la edición de cada ciudad."
      : "Label concept · A numbered strip of ivory ribbon sewn inside the hem. The number identifies the city edition."
    : index === 1
      ? es
        ? "Prueba del motivo. Más abajo puedes ver cómo quedaría junto al nombre de la ciudad."
        : "Motif study. See the hem below for the city name alongside the embroidery."
      : es
        ? "Imágenes ilustrativas · Los colores y el bordado pueden variar en el velo final."
        : "Concept images · Final colors and embroidery may vary.";

  function move(delta: number) {
    setIndex(i => (i + delta + views.length) % views.length);
  }

  return (
    <figure>
      <div className="edition-art">
        <Image key={image} src={image} unoptimized fill loading="eager" className="object-cover"
          style={{ objectPosition: index === 0 ? "81% center" : "center" }} alt={label ? "" : view.alt} />
        {label && (
          <div className="label-preview">
            <Image src={view.src} width={540} height={160} unoptimized alt={view.alt} />
          </div>
        )}
        <button className="enlarge-study" aria-label={es ? "Ampliar diseño" : "Enlarge design"} aria-haspopup="dialog"
          onClick={() => dialog.current?.showModal()}>
          {es ? "Ampliar" : "Enlarge"}
        </button>
      </div>
      <div className="gallery-controls">
        {views.map((option, i) => (
          <button key={option.src} aria-pressed={index === i} onClick={() => setIndex(i)}>{option.name}</button>
        ))}
      </div>
      <figcaption className="text-xs text-warm-gray leading-relaxed" aria-live="polite">{caption}</figcaption>
      <dialog ref={dialog} className="design-viewer" aria-label={es ? `Galería del velo de ${edition.city}` : `${edition.city} design gallery`}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
        onKeyDown={event => {
          if (event.key === "ArrowRight") move(1);
          if (event.key === "ArrowLeft") move(-1);
        }}>
        <div>
          <button className="viewer-close" aria-label={es ? "Cerrar galería" : "Close gallery"} onClick={() => dialog.current?.close()}>
            {es ? "Cerrar" : "Close"}
          </button>
          <Image src={view.src} key={view.src} unoptimized width={1400} height={900} alt={view.alt} />
          <div>
            <button aria-label={es ? "Vista anterior" : "Previous view"} onClick={() => move(-1)}>{es ? "Anterior" : "Previous"}</button>
            <p aria-live="polite">{edition.city} · {view.name}
              <span>{es
                ? `Vista previa · ${index + 1} de ${views.length}`
                : `Design preview · ${index + 1} of ${views.length}`}</span>
            </p>
            <button aria-label={es ? "Vista siguiente" : "Next view"} onClick={() => move(1)}>{es ? "Siguiente" : "Next"}</button>
          </div>
        </div>
      </dialog>
    </figure>
  );
}
