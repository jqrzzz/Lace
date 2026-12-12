"use client";

import Image from "next/image";
import { useState } from "react";
import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import s from "./AtelierStory.module.css";

const chapters = [
  {
    image: "lace", href: "/journal/bali-to-guadalajara",
    en: ["The fabric", "Lace laid out beside spools of thread", "A length of Bali lace lies open on the table. Follow the curve of a single flower and you’ll see where one scallop ends and the next begins.", "Follow the lace"],
    es: ["El encaje", "Encaje extendido junto a varios carretes de hilo", "Extendemos el encaje de Bali sobre la mesa. Si sigues con la mirada el contorno de una flor, verás dónde termina una onda y empieza la siguiente.", "Sigue el recorrido del encaje"],
  },
  {
    image: "stitching", href: "/story",
    en: ["The stitches", "Hands guiding a needle through the lace", "At the edge that will frame a face, a few small stitches can change how the lace falls. This is the part we finish by hand in Guadalajara.", "Meet the family"],
    es: ["Las puntadas", "Manos que pasan una aguja por el encaje", "En el borde que enmarca el rostro, unas cuantas puntadas pueden cambiar la caída del encaje. Ese acabado lo hacemos a mano en Guadalajara.", "Conoce a la familia"],
  },
  {
    image: "giving", href: "/mission",
    en: ["The gift", "Two folded veils side by side, one tied with ribbon", "There’s a reason to picture two veils on the table. When one is purchased, we set another aside for a sister in a church community.", "How giving works"],
    es: ["El regalo", "Dos velos doblados, uno con un listón vino", "Hay una razón para imaginar dos velos sobre la mesa. Cuando alguien compra uno, apartamos otro para una hermana de la iglesia.", "Cómo regalamos los velos"],
  },
  {
    image: "generations", href: "/journal/language-of-lace",
    en: ["The tradition", "Two generations in lace veils together in church", "A familiar hand smooths the lace at your temple. Years later, you find yourself doing the same for someone sitting beside you.", "Read The Language of Lace"],
    es: ["La tradición", "Dos generaciones con velos de encaje en la iglesia", "Una mano querida te acomoda el encaje junto a la sien. Años después, sin pensarlo, haces lo mismo por quien se sienta a tu lado.", "Lee El lenguaje del encaje"],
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
        <Image key={chapter.image} src={`/images/story/${chapter.image}.webp`} fill unoptimized alt={alt} />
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
