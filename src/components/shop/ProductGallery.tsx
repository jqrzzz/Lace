"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { studyFor } from "@/lib/veil-images";
import ProductPortrait, { type ProductPortraitProps } from "./ProductPortrait";
import styles from "./ProductGallery.module.css";

export default function ProductGallery(props: ProductPortraitProps) {
  const lang = useLocale();
  const study = studyFor(props.slug, props.color);
  if (!study) return <ProductPortrait {...props} />;

  const es = lang === "es";
  const views = [
    { src: study.src, label: es ? "Caída" : "Drape", alt: study.alt(lang) },
    { src: study.detail, label: es ? "Encaje" : "Lace detail", alt: study.caption[lang] },
    {
      src: "/images/story/stitching.webp", label: es ? "Acabado" : "Handwork",
      alt: es ? "Una mano guía la aguja por el borde del encaje" : "A needle guided by hand along the scalloped edge",
    },
  ];
  // A color change returns to its portrait, even from the close-up.
  return <Gallery key={study.src} views={views} frame={props.className} />;
}

interface View { src: string; label: string; alt: string }

function Gallery({ views, frame }: { views: View[]; frame?: string }) {
  const [index, setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const es = useLocale() === "es";
  const current = views[index];
  const label = es ? "Galería del velo" : "Veil gallery";
  const move = (direction: number) => setIndex(i => (i + direction + views.length) % views.length);

  return (
    <div role="group" aria-label={label} onKeyDown={event => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      move(event.key === "ArrowRight" ? 1 : -1);
    }}>
      <button type="button" className={styles.frame + " " + (frame ?? "")}
        aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        <Image key={current.src} src={current.src} alt={current.alt} fill
          preload={index === 0} sizes="(min-width: 1024px) 44vw, 90vw"
          className={index === 0 ? "object-cover object-top" : "object-cover"} />
        <span>{es ? "Ampliar" : "Enlarge"}</span>
      </button>
      <div className={styles.choices}>
        {views.map((view, i) => (
          <button key={view.label} type="button" aria-pressed={i === index} onClick={() => setIndex(i)}>
            <Image src={view.src} width={40} height={51} alt="" />{view.label}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="mt-3 text-sm text-warm-gray">{current.alt}</p>
      <dialog ref={dialog} className="design-viewer" aria-label={label}
        onClick={e => { if (e.target === dialog.current) dialog.current?.close(); }}>
        <div>
          <button type="button" className="viewer-close" onClick={() => dialog.current?.close()}>{es ? "Cerrar" : "Close"}</button>
          <Image key={current.src} src={current.src} alt={current.alt} width={820} height={900} unoptimized />
          <div>
            <button type="button" onClick={() => move(-1)}>{es ? "Anterior" : "Previous"}</button>
            <p aria-live="polite">{current.label}<span>{index + 1} / {views.length}</span></p>
            <button type="button" onClick={() => move(1)}>{es ? "Siguiente" : "Next"}</button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
