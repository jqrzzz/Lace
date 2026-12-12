"use client";

import Image from "next/image";
import { useState } from "react";
import Link from "@/components/StoreLink";
import Pendant, { finishes } from "@/components/traveler/Pendant";
import { EDITIONS, localizeEdition } from "@/lib/traveler";
import type { Locale } from "@/lib/i18n";
import s from "./Signature.module.css";

export default function Signature({ lang }: { lang: Locale }) {
  const es = lang === "es";
  const [selected, select] = useState(0);
  const [zoom, setZoom] = useState(false);
  const edition = localizeEdition(EDITIONS[selected], lang);
  const metal = finishes[edition.finish][lang];

  return (
    <section id="signature" className={s.study} aria-labelledby="signature-title">
      <button type="button" className={s.plate} aria-pressed={zoom} data-zoom={zoom}
        aria-label={es ? "Ampliar el grabado" : "Magnify the engraving"}
        onClick={() => setZoom(!zoom)}
        onPointerMove={event => {
          if (event.pointerType === "touch" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          const el = event.currentTarget;
          const rect = el.getBoundingClientRect();
          const x = (event.clientX - rect.left) / rect.width;
          const y = (event.clientY - rect.top) / rect.height;
          el.style.setProperty("--view-x", (32 + x * 36) + "%");
          el.style.setProperty("--view-y", (27 + y * 36) + "%");
          el.style.setProperty("--light", (x * 115 - 56) + "%");
        }}
        onPointerLeave={event => {
          for (const prop of ["--view-x", "--view-y", "--light"]) event.currentTarget.style.removeProperty(prop);
        }}
      >
        {EDITIONS.map(({ finish }) => (
          <Image key={finish} fill unoptimized src={"/images/pendant/" + finish + ".webp"} alt="" data-active={finish === edition.finish} />
        ))}
        <span className={s.zoom}>{zoom ? "−" : "+"} &nbsp; {zoom ? es ? "Ver el dije" : "Full view" : es ? "Ampliar" : "Magnify"}</span>
      </button>
      <div className={s.copy}>
        <p className="studio-kicker">{es ? "Nuestro sello · Propuesta" : "Our signature · Design study"}</p>
        <h2 id="signature-title">{es ? <>El dije de <em>La Luz</em></> : <>The La Luz <em>pendant</em></>}</h2>
        <p>{es
          ? "Doce pétalos grabados en un disco de 19 mm. Dos puntadas por los ojillos lo sujetan a la orilla reforzada de la chalina, a ras del encaje."
          : "Twelve petals engraved on a 19 mm disc, about the size of a penny. Two stitches through the eyelets hold it flat against the reinforced edge of the lace."}</p>
        <div className={s.choices} role="group" aria-label={es ? "Acabados del dije" : "Pendant finishes"}>
          {EDITIONS.map(({ finish }, i) => (
            <button key={finish} type="button" onClick={() => select(i)} aria-pressed={i === selected}>
              <Pendant finish={finish} className={s.coin} />
              {finishes[finish][lang]}
            </button>
          ))}
        </div>
        <div className={s.details} aria-live="polite" aria-atomic="true">
          <p>{es ? <>Tono {metal.toLowerCase()} sobre encaje {edition.color.toLowerCase()}</>
            : <>{metal} tone on {edition.color.toLowerCase()} lace</>}</p>
          <Link href={"/design?church=series-" + edition.slug + "&design=" + edition.slug} className="studio-link">
            {es ? "Probar con " : "Try with "}{edition.city}
          </Link>
        </div>
        <small>{es ? "Ilustración ampliada. El dije está en desarrollo y aún no se incluye en los pedidos."
          : "Enlarged illustration. The pendant is in development and is not yet included with orders."}</small>
      </div>
    </section>
  );
}
