"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, Printer, X } from "lucide-react";
import type { Edition } from "@/lib/traveler";

export function PrintCard() {
  return <button className="studio-link" onClick={() => window.print()}><Printer /> Print keepsake card</button>;
}

const views = ["Embroidery", "Drape", "Woven label"] as const;

export default function Gallery({ edition }: { edition: Edition }) {
  const [index, setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const view = views[index];
  const portrait = view === "Drape";
  const label = view === "Woven label";
  const image = portrait ? edition.portrait : edition.detail;
  const labelAsset = `/brand/${edition.slug}-label.svg`;
  const alt = label ? `Lace by La Luz woven label, number ${edition.number}, ${edition.city}`
    : portrait ? `${edition.city} veil draped over the head and shoulders`
      : `${edition.motif} embroidery on ${edition.color.toLowerCase()} lace`;

  function move(delta: number) {
    setIndex(i => (i + delta + views.length) % views.length);
  }

  return (
    <figure>
      <div className="edition-art">
        <Image key={image} src={image} unoptimized fill loading="eager" className="object-cover"
          style={{ objectPosition: portrait ? "81% center" : "center" }} alt={label ? "" : alt} />
        {label && (
          <div className="label-preview">
            <Image src={labelAsset} width={540} height={160} unoptimized alt={alt} />
          </div>
        )}
        <button className="enlarge-study" aria-label="Enlarge design" aria-haspopup="dialog"
          onClick={() => dialog.current?.showModal()}>
          <Maximize2 size={18} />
        </button>
      </div>
      <div className="gallery-controls">
        {views.map((option, i) => (
          <button key={option} aria-pressed={view === option} onClick={() => setIndex(i)}>{option}</button>
        ))}
      </div>
      <figcaption className="text-xs text-warm-gray leading-relaxed" aria-live="polite">
        {label
          ? "Label concept · A numbered strip of ivory ribbon sewn inside the hem. The number identifies the city edition."
          : "Concept images · Final colors and embroidery may vary."}
      </figcaption>
      <dialog ref={dialog} className="design-viewer" aria-label={`${edition.city} design gallery`}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
        onKeyDown={event => {
          if (event.key === "ArrowRight") move(1);
          if (event.key === "ArrowLeft") move(-1);
        }}>
        <div>
          <button className="viewer-close" aria-label="Close gallery" onClick={() => dialog.current?.close()}><X /></button>
          <Image src={label ? labelAsset : image} key={view} unoptimized width={1400} height={900} alt={alt} />
          <div>
            <button aria-label="Previous view" onClick={() => move(-1)}><ChevronLeft /></button>
            <p aria-live="polite">{edition.city} · {view}<span>Design preview · {index + 1} of {views.length}</span></p>
            <button aria-label="Next view" onClick={() => move(1)}><ChevronRight /></button>
          </div>
        </div>
      </dialog>
    </figure>
  );
}
