"use client";

import Image from "next/image";
import Link from "@/components/StoreLink";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import s from "./Craft.module.css";

const chapters = [
  {
    image: "craft/arch", href: "/journal/bali-to-guadalajara",
    en: ["Choosing the lace", "The first test is light", "Held to the window, the spaces between the flowers become as important as the flowers themselves. Look at the fine open mesh, then at the denser stitching that gives each petal its outline.", "Trace the journey from Bali", "Sunlight through the scalloped edge of ivory lace"],
    es: ["Elegir el encaje", "La luz es la primera prueba", "Frente a la ventana, los espacios entre las flores importan tanto como las flores mismas. Mira primero el tul fino y después las puntadas más juntas que dibujan cada pétalo.", "Sigue el viaje desde Bali", "La luz del sol pasa por el borde festoneado del encaje"],
  },
  {
    image: "story/lace", href: "/lookbook",
    en: ["The cut", "Where the flowers fall", "A scallop is one curve along the edge. Follow the repeated curves across the cloth. We place the first curve near the temple, then shape a short point at the nape. The lace falls clear of the collar.", "Compare the lace", "Scalloped lace, scissors and thread on a wooden worktable"],
    es: ["El corte", "La caída de las flores", "Cada curva de la orilla forma parte del festón. Sigue las ondas a lo largo de la tela. Colocamos la primera onda cerca de la sien y recortamos una punta corta en la nuca. El encaje queda por encima del cuello de la blusa.", "Compara los encajes", "Encaje, tijeras e hilo sobre una mesa de madera"],
  },
  {
    image: "story/stitching", href: "/story",
    en: ["Finishing by hand", "A soft line at the temple", "In Guadalajara, the border is finished by hand. A stitch pulled too tightly gathers the mesh. Along the part of the veil that rests against the temple, the edge needs to lie softly.", "Meet the family", "Hands guiding a needle along an ivory lace edge"],
    es: ["El acabado a mano", "Un borde suave en la sien", "En Guadalajara terminamos la orilla a mano. Si apretamos demasiado una puntada, el tul se frunce. En la parte del velo que descansa sobre la sien, la orilla debe quedar suave.", "Conoce a la familia", "Manos que guían una aguja por la orilla de un encaje marfil"],
  },
  {
    image: "pendant/rose", href: "/#signature",
    en: ["The final detail", "A rosette at the edge", "In our design, a pair of fine stitches holds a 19 mm pendant flat against the reinforced edge. Before the first release, we’ll check the weight, test the eyelets and see how the lace falls after washing.", "Compare the four finishes", "A rose gold tone pendant on pink lace, fastened through two small eyelets"],
    es: ["El último detalle", "Una roseta en la orilla", "En nuestro diseño, dos puntadas sujetan un dije de 19 mm a ras de la orilla reforzada. Antes del lanzamiento revisaremos el peso, probaremos los ojillos y veremos cómo cae el encaje después del lavado.", "Compara los cuatro acabados", "Dije en tono oro rosa sobre encaje rosa, sujeto por dos ojillos"],
  },
];

export default function Bench({ lang }: { lang: Locale }) {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    // Use an ordinary illustrated article on small screens, when motion is
    // reduced or without JS. No scroll capture, custom wheel or touch events.
    const steps = Array.from(el.querySelectorAll("[data-step]"));
    let observer: IntersectionObserver;
    function followChapters() {
      observer?.disconnect();
      // Vertical percentage margins use the width of the root. Keep a strip
      // at reading height even on an ultrawide desktop or a short laptop.
      const margin = Math.floor(window.innerHeight * .46);
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(steps.indexOf(entry.target));
        }
      }, { rootMargin: "-" + margin + "px 0px" });
      steps.forEach(node => observer.observe(node));
    }
    el.dataset.ready = "yes";
    followChapters();
    window.addEventListener("resize", followChapters);
    return () => {
      window.removeEventListener("resize", followChapters);
      observer.disconnect();
      delete el.dataset.ready;
    };
  }, []);

  return (
    <div className={s.bench} ref={root}>
      <div className={s.scene} aria-hidden="true">
        {chapters.map(({ image }, i) => (
          <Image key={image} src={"/images/" + image + ".webp"} alt="" unoptimized fill data-show={i === active} />
        ))}
        <span>0{active + 1} / 04</span>
      </div>
      <div>
        {chapters.map((chapter, i) => {
          const [kicker, heading, copy, action, alt] = chapter[lang];
          return (
            <section key={chapter.image} id={"step-" + (i + 1)} data-step={i} className={s.step}>
              <Image alt={alt} unoptimized width={760} height={504} src={"/images/" + chapter.image + ".webp"} />
              <div>
                <p className="studio-kicker">0{i + 1} &nbsp; / &nbsp; {kicker}</p>
                <h2>{heading}</h2>
                <p>{copy}</p>
                <Link className="studio-link" href={chapter.href}>{action}</Link>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
