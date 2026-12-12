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
    en: ["The cut", "Where the flowers fall", "A scallop is one curve along the edge. Follow the repeated curves across the cloth. Where a cut starts changes how the flowers frame a face, and a longer drape calls for more lace.", "Compare the silhouettes", "Scalloped lace, scissors and thread on a wooden worktable"],
    es: ["El corte", "La caída de las flores", "Cada curva de la orilla forma parte del festón. Sigue las ondas a lo largo de la tela. El punto de inicio del corte cambia la forma en que las flores enmarcan el rostro. Una caída más larga requiere más encaje.", "Compara las siluetas", "Encaje, tijeras e hilo sobre una mesa de madera"],
  },
  {
    image: "story/stitching", href: "/story",
    en: ["Finishing by hand", "A soft line at the temple", "In Guadalajara, the border is finished by hand. A stitch pulled too tightly gathers the mesh. Along the part of the veil that rests against the temple, the edge needs to lie softly.", "Meet the family", "Hands guiding a needle along an ivory lace edge"],
    es: ["El acabado a mano", "Un borde suave en la sien", "En Guadalajara terminamos la orilla a mano. Si apretamos demasiado una puntada, el tul se frunce. En la parte del velo que descansa sobre la sien, la orilla debe quedar suave.", "Conoce a la familia", "Manos que guían una aguja por la orilla de un encaje marfil"],
  },
  {
    image: "craft/thread", href: "/design",
    en: ["A signature in progress", "A little light at the hem", "Our proposed mark has twelve petals worked in champagne-gold thread. The idea is to sew a reinforced tab into the edge so its weight stays off the open lace. The Traveler sketches also pair a place name with a small symbol.", "Try a thread color", "Spools of gold, ivory and burgundy thread beside lace"],
    es: ["Un sello en desarrollo", "Un destello en el dobladillo", "Nuestra propuesta lleva doce pétalos en hilo de tono oro champaña. Queremos coser una etiqueta reforzada en la orilla para que el peso no recaiga sobre el tul. En las chalinas viajeras añadimos el nombre de un lugar y un pequeño símbolo.", "Prueba un color de hilo", "Carretes de hilo dorado, marfil y vino junto al encaje"],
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
