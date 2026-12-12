import Image from "next/image";
import s from "./Editorial.module.css";

const descriptions = {
  lace: {
    en: "Ivory lace, spools of thread and small scissors on a wooden worktable",
    es: "Encaje marfil, carretes de hilo y unas tijeras pequeñas sobre una mesa de madera",
  },
  stitching: {
    en: "Hands finishing the edge of a lace veil",
    es: "Unas manos dan las últimas puntadas a la orilla de un velo de encaje",
  },
  courtyard: {
    en: "Sheer lace and bougainvillea framing a sunny courtyard in Guadalajara",
    es: "Un velo y una bugambilia enmarcan un patio soleado de Guadalajara",
  },
  giving: {
    en: "Two folded veils side by side, one tied with a burgundy ribbon",
    es: "Dos velos doblados, uno de ellos atado con un listón color vino",
  },
  generations: {
    en: "A mother and daughter seen from behind at church, one in ivory lace, the other in blush",
    es: "Una madre y su hija de espaldas en la iglesia, una con velo marfil y la otra con velo rosa claro",
  },
  dressing: {
    en: "An older woman adjusts a younger woman’s veil just above her ear",
    es: "Una mujer mayor le acomoda el velo a una joven a la altura de la sien",
  },
  walk: {
    en: "Two women in lace veils walk arm in arm past sunlit columns",
    es: "Dos mujeres con velos de encaje caminan del brazo por un corredor con columnas",
  },
  hymn: {
    en: "A floral veil beside a worn hymnal on a wooden pew",
    es: "Un velo de flores junto a un himnario gastado en una banca de madera",
  },
};

type Props = {
  name: keyof typeof descriptions;
  es: boolean;
  caption: string;
  preload?: boolean;
};

export default function Artwork({ name, es, caption, preload }: Props) {
  return (
    <figure className={s.figure}>
      <Image
        src={`/images/story/${name}.webp`}
        alt={descriptions[name][es ? "es" : "en"]}
        width={750}
        height={500}
        sizes="(min-width: 1300px) 565px, (min-width: 752px) 44vw, 90vw"
        preload={preload}
      />
      <figcaption>{es ? "Ilustración" : "Illustration"} · {caption}</figcaption>
    </figure>
  );
}
