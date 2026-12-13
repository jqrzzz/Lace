"use client";

import Image from "next/image";
import { useState } from "react";
import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import s from "./AtelierStory.module.css";

const chapters = [
  {
    image: "craft/thread", href: "/craft",
    en: ["The craft", "Champagne thread beside lace at the worktable", "Bring the lace to a window. The open mesh catches the light first, then the ridges along the petals. Come into the workroom and follow one veil from the first cut to the last stitch.", "Step inside the workroom"],
    es: ["El oficio", "Hilo color champaña junto al encaje en la mesa del taller", "Acerca el encaje a la ventana. La luz pasa primero por el tul y luego ilumina el relieve de los pétalos. Entra al taller para seguir un velo desde el primer corte hasta la última puntada.", "Visita el taller"],
  },
  {
    image: "traveler/bogota", href: "/design",
    en: ["The place", "Embroidered mountains beside a silver-tone pendant on periwinkle lace", "Think of the city where you first wore a veil. What reminds you of that place? Try a flower, a tree or the outline of the hills in metallic thread.", "Sketch a Traveler veil"],
    es: ["El lugar", "Montañas bordadas junto a un dije en tono plata sobre encaje azul lavanda", "Piensa en la ciudad donde usaste un velo por primera vez. ¿Qué te recuerda ese lugar? Prueba una flor, un árbol o la silueta de los cerros en hilo metálico.", "Diseña una chalina viajera"],
  },
  {
    image: "craft/parcel", href: "/gift",
    en: ["The note", "An envelope and a veil wrapped for giving", "If the veil is for someone else, tell her what you remember. A Sunday together, a hymn she loves, the way she helped you pin your first veil.", "Write a keepsake card"],
    es: ["La carta", "Un sobre y un velo envuelto para regalo", "Si el velo es para alguien más, cuéntale lo que recuerdas. Un domingo juntas, su himno favorito, el día que te ayudó a sujetar tu primer velo.", "Escribe una tarjeta"],
  },
  {
    image: "story/giving", href: "/impact",
    en: ["The gift", "Two folded veils side by side, one tied with ribbon", "There’s a reason to picture two veils on the table. When you choose one, we set another aside for a sister. See how we follow that gift to her city.", "Read the giving report"],
    es: ["El regalo", "Dos velos doblados, uno con un listón vino", "Hay una razón para imaginar dos velos sobre la mesa. Cuando eliges uno, apartamos otro para una hermana. Conoce cómo seguimos el recorrido de ese regalo hasta su ciudad.", "Ver el informe de entregas"],
  },
];

export default function AtelierStory() {
  const [active, setActive] = useState(0);
  const lang = useLocale();
  const es = lang === "es";
  const chapter = chapters[active];
  const [, alt, text, label] = chapter[lang];
  return (
    <section className={s.spread} aria-labelledby="making-heading">
      <div className={s.photo}>
        {chapters.map((item, i) => (
          <Image key={item.image} src={`/images/${item.image}.webp`} fill unoptimized
            data-active={i === active} alt={i === active ? alt : ""} />
        ))}
        <span>0{active + 1} &nbsp; / &nbsp; 0{chapters.length}</span>
      </div>
      <div className={s.copy}>
        <p className="studio-kicker">{es ? "En el taller" : "Inside the studio"}</p>
        <h2 id="making-heading">{es ? <>De mano <em>en mano</em></> : <>From hand <em>to hand</em></>}</h2>
        <div className={s.chapters}>
          {chapters.map((item, i) => <button key={item.image} type="button" aria-pressed={i === active}
            aria-controls="chapter-copy" onClick={() => setActive(i)}>{item[lang][0]}</button>)}
        </div>
        <div id="chapter-copy" key={active} className={s.passage}>
          <p>{text}</p>
          <Link className="studio-link" href={chapter.href}>{label}</Link>
        </div>
        <span className="sr-only" aria-live="polite">{text}</span>
        <p className={s.credit}>{es ? "Escenas ilustradas de nuestra historia." : "Illustrated scenes from our story."}</p>
      </div>
    </section>
  );
}
