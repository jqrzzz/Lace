"use client";

import Image from "next/image";
import { useId, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { EDITIONS, localizeEdition, type Edition } from "@/lib/traveler";
import { MetalThread, threads, type Thread } from "./MetalThread";
import Pendant, { finishes, type Finish } from "./Pendant";
import s from "./HemStudy.module.css";

// Keep both the face and short scalloped edge in a portrait crop.
export const drapePosition: Record<Edition["slug"], string> = {
  guadalajara: "88% center", manila: "92% center", nairobi: "75% center", bogota: "79% center",
};

type Study = { slug?: string; lang: Locale; city?: string; finish?: Finish };
type Detail = "hem" | "city" | "rosette";
type Embroidery = { thread: Thread; name: string; note: string };
type Placement = {
  path: string;
  maxWidth: number;
  center: [number, number];
  jewel: [number, number, number];
};

// Coordinates are on the original 758 × 502 textile illustrations. Each
// baseline follows a different fold. The pendant lies on dense scallops.
const placements: Record<Edition["slug"], Placement> = {
  guadalajara: {
    path: "M199 204 C221 414 526 410 552 195", maxWidth: 282,
    center: [377, 326], jewel: [544, 377, -35],
  },
  manila: {
    path: "M241 155 Q365 62 531 77", maxWidth: 225,
    center: [374, 121], jewel: [537, 367, -38],
  },
  nairobi: {
    path: "M229 316 Q378 342 523 315", maxWidth: 238,
    center: [382, 298], jewel: [528, 386, -34],
  },
  bogota: {
    path: "M204 274 Q286 324 381 293 T556 262", maxWidth: 274,
    center: [377, 260], jewel: [520, 360, -32],
  },
};

function lettering(name: string) {
  const letters = Array.from(name.normalize("NFC").toUpperCase());
  if (letters.length > 54) letters.splice(53, letters.length, "…");
  // Allow a third row for cities that include a local name in parentheses.
  // Seek the closest word break without creating an overly long line.
  const rows = letters.length <= 14 ? 1 : letters.length <= 36 ? 2 : 3;
  const result: string[] = [];
  for (let left = rows; left > 1; left--) {
    const mid = Math.ceil(letters.length / left);
    let split = mid;
    for (let i = 0; i <= 4; i++) {
      if (letters[mid + i] === " ") { split = mid + i; break; }
      if (letters[mid - i] === " ") { split = mid - i; break; }
    }
    result.push(letters.splice(0, split).join("").trim());
    if (letters[0] === " ") letters.shift();
  }
  return [...result, letters.join("")];
}

function Textile({ edition, name, embroidery, finish }: { finish: Finish; edition?: Edition; name?: string; embroidery?: Embroidery }) {
  const id = useId();
  const paint = (part: string) => `url(#${id}-${part})`;
  const place = edition && placements[edition.slug];
  const [x, y, angle] = place?.jewel ?? [345, 275, 36];
  const lines = name ? lettering(name) : [];
  const note = embroidery?.note.trim();
  const thread = embroidery?.thread ?? "gold";
  // Build away from the motif. The Manila inscription sits above the flower,
  // so its extra rows need to grow upwards, towards the edge of the cloth.
  const above = edition?.slug === "manila";
  const size = lines.length === 3 ? (above && note ? 16 : 19) : lines.length === 2 ? 26 : 35;
  const height = size + 2;
  const firstLine = !embroidery ? -(lines.length - 1) * height / 2
    : above ? -(lines.length - 1) * height - (note ? 23 : 0)
    : (size - 35) * .75 + (lines.length > 1 ? 4 : 0);
  const noteLine = above || !lines.length ? 0 : firstLine + (lines.length - 1) * height + 25;
  const { edge, mid, high } = threads[thread];
  const gold = thread === "gold";
  return (
    <svg className={s.overlay} viewBox="0 0 758 502" aria-hidden="true" focusable="false">
      {edition && !gold && <MetalThread edition={edition} thread={thread} />}
      <defs>
        {!gold && (
          <>
            <linearGradient id={`${id}-metal`} x1="0" y1="1" x2=".85" y2=".15">
              <stop stopColor={edge} />
              <stop offset=".27" stopColor={high} />
              <stop offset=".44" stopColor={mid} />
              <stop offset=".75" stopColor={high} />
              <stop offset="1" stopColor={mid} />
            </linearGradient>
            <pattern id={`${id}-fiber`} width="3" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
              <path d="M.5 0V4" stroke={edge} strokeOpacity=".55" />
              <path d="M2 0V4" stroke={high} strokeOpacity=".7" />
            </pattern>
          </>
        )}
        <linearGradient id={`${id}-gold`} x1="0" y1="1" x2=".85" y2=".15">
          <stop stopColor="#8c4b12" />
          <stop offset=".21" stopColor="#efb861" />
          <stop offset=".28" stopColor="#fff2bf" />
          <stop offset=".43" stopColor="#bf7929" />
          <stop offset=".68" stopColor="#f4c479" />
          <stop offset=".74" stopColor="#fff5bc" />
          <stop offset="1" stopColor="#a16321" />
        </linearGradient>
        <pattern id={`${id}-thread`} width="3" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
          <path d="M.5 0V4" stroke="#7f4516" strokeOpacity=".48" />
          <path d="M2 0V4" stroke="#fff5c3" strokeOpacity=".7" />
        </pattern>
        {place && (
          <>
            <path id={`${id}-fold`} d={place.path} />
            <g id={`${id}-letters`}>
              {lines.map((line, i) => (
                <text key={i} textAnchor="middle" fontFamily="var(--font-heading)" fontWeight={700} letterSpacing={2.4}
                  fontSize={size} transform={`translate(0 ${firstLine + i * height})`}>
                  <textPath href={`#${id}-fold`} startOffset="50%" lengthAdjust="spacingAndGlyphs"
                    textLength={Math.min(place.maxWidth, Array.from(line).length * size * .77)}>
                    {line}
                  </textPath>
                </text>
              ))}
              {note && (
                <text textAnchor="middle" fontFamily="var(--font-heading)" fontWeight={700} letterSpacing={2}
                  fontSize={21} transform={`translate(0 ${noteLine})`}>
                  <textPath href={`#${id}-fold`} startOffset="50%" lengthAdjust="spacingAndGlyphs"
                    textLength={Math.min(place.maxWidth, Array.from(note).length * 13)}>
                    {note.toUpperCase()}
                  </textPath>
                </text>
              )}
            </g>
          </>
        )}
      </defs>
      {place && (
        <g strokeLinejoin="round" className={s.letters}>
          <use href={`#${id}-letters`} fill={edge} stroke={gold ? "#512608" : edge} strokeWidth="2" transform="translate(0 1)" />
          <use href={`#${id}-letters`} fill={paint(gold ? "gold" : "metal")} stroke={gold ? "#af6827" : mid} strokeWidth=".55" />
          <use href={`#${id}-letters`} fill={paint(gold ? "thread" : "fiber")} stroke={gold ? "#fff0ba" : high} strokeWidth=".6" transform="translate(0 -.55)" />
        </g>
      )}
      <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${place ? ".99 .92" : "1.66 1.55"})`}>
        <svg x="-55" y="-55" width="110" height="110">
          <Pendant finish={finish} />
        </svg>
      </g>
    </svg>
  );
}

export function HemArt({ slug, lang, city, detail = "hem", embroidery, finish }: Study & { detail?: Detail; embroidery?: Embroidery }) {
  const source = EDITIONS.find(item => item.slug === slug);
  const edition = source && localizeEdition(source, lang);
  const name = edition && (embroidery?.name.trim() ?? (city?.trim() || edition.city));
  const note = embroidery?.note.trim();
  const es = lang === "es";
  const place = edition && placements[edition.slug];
  const metal = finish ?? edition?.finish ?? "gold";
  const jewel = es
    ? `Dije de 19 mm con la roseta de Lace by La Luz, acabado en tono ${finishes[metal].es.toLowerCase()}`
    : `19 mm Lace by La Luz rosette pendant with a ${finishes[metal].en.toLowerCase()} finish`;
  let alt = es ? `Vista previa. ${jewel}.` : `Design preview. ${jewel}.`;
  if (edition && detail !== "rosette") {
    alt = es
      ? `Vista previa de la chalina. ${name} junto al bordado de ${edition.motif.toLowerCase()}. ${jewel}.`
      : `Veil preview. ${name} sewn beside the ${edition.motif.toLowerCase()} embroidery. ${jewel}.`;
    if (embroidery) {
      alt = [edition.color, edition.motif, threads[embroidery.thread][lang], name, note, jewel].filter(Boolean).join(" · ");
    }
  }
  const scale = detail === "rosette" ? place ? 3.5 : 2.05 : detail === "city" ? 2 : 1;
  const [x, y] = detail === "rosette" ? place?.jewel ?? [345, 275] : place?.center ?? [379, 251];
  // Keep the lens within the original photograph even near the edge.
  const offset = (point: number, size: number) => {
    const bound = (scale - 1) * 50;
    return Math.max(-bound, Math.min(bound, (0.5 - point / size) * scale * 100));
  };
  return (
    <div className={s.photo} role="img" aria-label={alt}
      onPointerMove={event => {
        if (event.pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const rect = event.currentTarget.getBoundingClientRect();
        event.currentTarget.style.setProperty("--pendant-glide", String(2 * (event.clientX - rect.left) / rect.width - 1));
      }}
      onPointerLeave={event => event.currentTarget.style.removeProperty("--pendant-glide")}>
      <div className={s.lens} style={{ transform: `translate(${offset(x, 758)}%, ${offset(y, 502)}%) scale(${scale})` }}>
        <Image width={758} height={502} alt="" src={edition?.detail ?? "/images/shop/grace-detail.webp"} unoptimized />
        <Textile finish={metal} edition={edition} name={name} embroidery={embroidery} />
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
  // A new destination should start at the full hem even if the previous
  // design was left at a close-up of its pendant.
  return <DetailViewer {...props} key={`${props.slug}-${props.city}`} />;
}

function DetailViewer({ lang, slug, city, finish }: Study) {
  const [detail, setDetail] = useState<Detail>("hem");
  const id = useId();
  const es = lang === "es";
  const hasCity = EDITIONS.some(item => item.slug === slug);
  const labels = es
    ? { hem: "Dobladillo", city: "Nombre", rosette: "Dije" }
    : { hem: "Full hem", city: "City name", rosette: "Pendant" };
  const options: Detail[] = hasCity ? ["hem", "city", "rosette"] : ["hem", "rosette"];
  return (
    <figure className={s.study}>
      <div id={id}>
        <HemArt finish={finish} slug={slug} lang={lang} city={city} detail={detail} />
      </div>
      <div className={s.controls} role="group" aria-label={es ? "Ampliar detalles del velo" : "Inspect the veil details"}>
        {options.map(option => (
          <button key={option} type="button" aria-controls={id} aria-pressed={detail === option} onClick={() => setDetail(option)}>
            {labels[option]}
          </button>
        ))}
      </div>
    </figure>
  );
}
