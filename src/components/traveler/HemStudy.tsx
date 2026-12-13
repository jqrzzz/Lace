"use client";

import Image from "next/image";
import { useId, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { EDITIONS, localizeEdition, type Edition } from "@/lib/traveler";
import { ColorStudy, studies, threads, type Thread } from "./MetalThread";
import { finishes, type Finish } from "./Pendant";
import s from "./HemStudy.module.css";

// Keep the shoulder line and pendant in the portrait crop.
export const drapePosition: Record<Edition["slug"], string> = {
  guadalajara: "82% center", manila: "83% center", nairobi: "80% center", bogota: "79% center",
};

type Study = { slug: Edition["slug"]; lang: Locale; finish?: Finish; thread?: Thread };
const views = ["hem", "motif", "rosette"] as const;
type Detail = typeof views[number];

function lensTransform(slug: Edition["slug"], detail: Detail) {
  const { motif, disc } = studies[slug];
  const [x, y] = detail === "motif" ? motif : disc;
  const scale = detail === "motif" ? motif[2] : detail === "rosette" ? 142 / disc[2] : 1;
  // Limit panning to the cropped portion of the image.
  const bound = (scale - 1) * 50;
  const offset = (point: number, size: number) =>
    Math.max(-bound, Math.min(bound, (0.5 - point / size) * scale * 100));
  return `translate(${offset(x, 576)}%, ${offset(y, 384)}%) scale(${scale})`;
}

export function HemArt({ slug, lang, detail = "hem", thread = "gold", finish }: Study & { detail?: Detail }) {
  const edition = localizeEdition(EDITIONS.find(item => item.slug === slug)!, lang);
  const metal = finish ?? edition.finish;
  const cloth = edition.color.toLowerCase();
  const fiber = threads[thread][lang].toLowerCase();
  const tone = finishes[metal][lang].toLowerCase();
  const jewel = lang === "es"
    ? `Dije de roseta de 19 mm en tono ${tone}.`
    : `19 mm rosette pendant in a ${tone} finish.`;
  const stitching = lang === "es"
    ? `${edition.motif} en hilo de color ${fiber} sobre encaje de color ${cloth}.`
    : `${edition.motif} embroidered in ${fiber} thread on ${cloth} lace.`;
  const alt = detail === "rosette" ? jewel : detail === "motif" ? stitching : stitching + " " + jewel;
  const altered = thread !== "gold" || metal !== edition.finish;

  return (
    <div className={s.photo} role="img" aria-label={alt} data-finish={metal} data-thread={thread}>
      <div className={s.lens} style={{ transform: lensTransform(slug, detail) }}>
        <Image width={1536} height={1024} alt="" src={edition.detail} unoptimized />
        {altered && (
          <svg className={s.overlay} viewBox="0 0 576 384" aria-hidden="true" focusable="false">
            <ColorStudy edition={edition} thread={thread} finish={metal} />
          </svg>
        )}
      </div>
      {detail === "rosette" && (
        <span key={metal} className={s.measure} aria-hidden="true">
          {finishes[metal][lang]} · 19 mm
        </span>
      )}
    </div>
  );
}

export default function HemStudy(props: Study) {
  return <DetailViewer {...props} key={props.slug} />;
}

function DetailViewer(props: Study) {
  const [detail, setDetail] = useState<Detail>("hem");
  const id = useId();
  const labels = props.lang === "es"
    ? { hem: "Orilla", motif: "Bordado", rosette: "Dije" }
    : { hem: "Full hem", motif: "Embroidery", rosette: "Pendant" };
  return (
    <figure className={s.study}>
      <div id={id}><HemArt {...props} detail={detail} /></div>
      <div className={s.controls} role="group" aria-label={props.lang === "es" ? "Ampliar detalles de la chalina" : "Inspect the chalina details"}>
        {views.map(option => (
          <button key={option} type="button" aria-controls={id} aria-pressed={detail === option} onClick={() => setDetail(option)}>
            {labels[option]}
          </button>
        ))}
      </div>
    </figure>
  );
}
