"use client";

import Image from "next/image";
import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import { collectionName, displayPrice } from "@/lib/catalog-i18n";
import type { Product } from "@/lib/products";
import { studyFor } from "@/lib/veil-images";
import { finishFor, finishes } from "@/components/traveler/Pendant";
import styles from "./MakingNotes.module.css";

// Each note applies to a particular combination of design details. Fall back
// to the catalog for new or revised styles rather than guessing fabric content.
const notes = new Map([
  ["luz-veil", {
    features: ["Pure Bali lace", "Clean modern edge finish"],
    en: "Light Bali lace falls from a clean edge. A simple finish leaves the outline of the veil visible without extra trim.",
    es: "El encaje ligero de Bali cae desde un borde sencillo. El acabado sin adornos deja ver el contorno del velo.",
  }],
  ["grace-veil", {
    features: ["Hand-finished Bali lace", "Scalloped edge detail"],
    en: "The small curves along the edge are called scallops. Finishing this Bali lace by hand means following each curve so the border frames the face.",
    es: "Las pequeñas ondas de la orilla forman un festón. El acabado a mano del encaje de Bali sigue cada curva para enmarcar el rostro.",
  }],
  ["rosa-veil", {
    features: ["Rose-petal lace motif", "Soft blush tones"],
    en: "Look closely at the blush lace. The rose petals are woven through the fabric, so the pattern continues across the whole drape, even beyond the border.",
    es: "En el encaje rosa, los pétalos están tejidos en toda la tela. El dibujo continúa a lo largo de la caída del velo, más allá del borde.",
  }],
  ["serena-veil", {
    features: ["Curved leaf motif", "Intricate lace border detail"],
    en: "Look at the leaves as they curl around the scallops. The tighter stitches give Serena a fuller edge across the shoulders, while open lace keeps the crown light.",
    es: "Sigue las hojas que rodean los festones. Las puntadas más juntas le dan a Serena una orilla más tupida sobre los hombros. En la coronilla, la malla abierta mantiene ligero el encaje.",
  }],
  ["hermosa-veil", {
    features: ["Large embroidered blooms", "All-over floral lace pattern", "Soft rolled edges"],
    en: "Wide flowers fill the spaces between smaller embroidered leaves on Hermosa. The outer edge turns under in a fine roll that follows the petals.",
    es: "En este acercamiento se aprecia el tamaño de las flores de Hermosa. Un dobladillo fino y enrollado sigue la curva de los pétalos.",
  }],
  ["esperanza-veil", {
    features: ["Gold-kissed lace threading", "Warm ivory base"],
    en: "Against the warm ivory lace, a second detail catches the light. Gold-toned thread traces the pattern along the border.",
    es: "Sobre el encaje marfil cálido destaca un segundo detalle. Un hilo de tono dorado recorre el dibujo del borde y atrapa la luz.",
  }],
]);

export default function MakingNotes({ product, color }: { product: Product; color?: string }) {
  const lang = useLocale();
  const es = lang === "es";
  const note = notes.get(product.slug);
  const matched = note && note.features.every(feature => product.features.includes(feature));
  const study = matched && studyFor(product.slug, color);
  const finish = finishes[finishFor(color ?? "")][lang].toLowerCase();
  const price = displayPrice(product.price, lang);

  return (
    <section className={styles.making} aria-labelledby="making-title">
      {study && (
        <div className={styles.detail}>
          <Image src={study.detail} alt={study.caption[lang]} fill
            sizes="(min-width: 800px) 50vw, 100vw" className="object-cover" />
        </div>
      )}
      <div className={styles.copy}>
        {product.collection && (
          <Link className="studio-kicker underline underline-offset-4"
            href={{ pathname: "/shop", query: { collection: product.collection } }}>
            {collectionName(product.collection, lang)}
          </Link>
        )}
        <h2 id="making-title">
          {es ? "Detrás del precio de" : "What goes into"} <em className="text-burgundy">{price}</em>
        </h2>
        <p>{matched ? note[lang] : (
          <Link className="underline underline-offset-4" href="/contact">
            {es ? "Consulta los materiales y el acabado de este modelo." : "Ask the studio about materials and finishing for this style."}
          </Link>
        )}</p>
        <p>{es ? "El precio refleja la cantidad de encaje y el trabajo de acabado. Por cada velo que compras, destinamos otro para una hermana."
          : "The price reflects how much lace the cut requires and how we finish the edge. For every veil you buy, we set aside another for a sister."}</p>
        {study && color && (
          <div className={styles.signature}>
            <p>{es
              ? `Proponemos un dije de 19 mm en tono ${finish}, con nuestra roseta grabada. Dos ojillos permiten coserlo a la orilla reforzada. El dije no está incluido en el precio.`
              : `Our proposed 19 mm pendant pairs this lace with a ${finish} finish. Two eyelets let us stitch the engraved rosette flat against the reinforced edge. This proposed detail isn’t included in the price.`}</p>
            <Link href="/#signature" className="studio-link">
              {es ? "Ver la propuesta de la roseta" : "Explore the proposed rosette"}
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
