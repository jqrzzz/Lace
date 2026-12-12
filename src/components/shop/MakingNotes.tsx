"use client";

import Image from "next/image";
import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import { collectionName, displayPrice } from "@/lib/catalog-i18n";
import type { Product } from "@/lib/products";
import { studyFor } from "@/lib/veil-images";
import styles from "./Collections.module.css";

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
    features: ["Extended cathedral-length drape", "Intricate lace border detail"],
    en: "A cathedral-length cut calls for more fabric and a longer run of detailed lace at the edge. That extra length lets the pattern fall down the back.",
    es: "El corte de largo catedral requiere más tela y un borde de encaje más largo. Esa extensión deja que el dibujo caiga por la espalda.",
  }],
  ["hermosa-veil", {
    features: ["Mantilla-style generous cut", "All-over floral lace pattern", "Soft rolled edges"],
    en: "This generous mantilla cut carries floral lace across the full width of the veil. A rolled finish softens the long outer edge.",
    es: "El corte amplio de mantilla lleva encaje floral en todo el ancho del velo. El dobladillo enrollado suaviza el contorno de la pieza.",
  }],
  ["esperanza-veil", {
    features: ["Gold-kissed lace threading", "Warm ivory base"],
    en: "Against the warm ivory lace, a second detail catches the light. Gold-toned thread traces the pattern along the border.",
    es: "Sobre el encaje marfil cálido destaca un segundo detalle. Un hilo de tono dorado recorre el dibujo del borde y atrapa la luz.",
  }],
]);

export default function MakingNotes({ product }: { product: Product }) {
  const lang = useLocale();
  const es = lang === "es";
  const note = notes.get(product.slug);
  const matched = note && note.features.every(feature => product.features.includes(feature));
  const study = matched && studyFor(product.slug);
  const price = displayPrice(product.price, lang);

  return (
    <section className={"studio-width " + styles.making} aria-labelledby="making-title">
      {study && (
        <div className={styles.detail}>
          <Image src={study.detail} alt={study.caption[lang]} fill
            sizes="(min-width: 800px) 40vw, 92vw" className="object-cover" />
        </div>
      )}
      <div className={styles.copy}>
        {product.collection && (
          <Link className="studio-kicker underline underline-offset-4"
            href={{ pathname: "/shop", query: { collection: product.collection } }}>
            {collectionName(product.collection, lang)}
          </Link>
        )}
        <h2 id="making-title" className="mt-4 mb-5 text-[clamp(2rem,3vw,3.5rem)] leading-none tracking-tight">
          {es ? "Qué incluye el precio de" : "What goes into"} <em className="text-burgundy">{price}</em>
        </h2>
        <p>{matched ? note[lang] : (
          <Link className="underline underline-offset-4" href="/contact">
            {es ? "Consulta los materiales y el acabado de este modelo." : "Ask the studio about materials and finishing for this style."}
          </Link>
        )}</p>
        <p>{es ? "El precio refleja la cantidad de encaje y el trabajo de acabado. Por cada velo que compras, destinamos otro para una hermana."
          : "The price reflects how much lace the cut requires and how we finish the edge. For every veil you buy, we set aside another for a sister."}</p>
        <div className={styles.signature}>
          <p>{es ? "Para futuros diseños estamos estudiando una roseta de hilo metálico en tono oro champaña sobre una etiqueta de tela reforzada. Es una propuesta y este velo no la incluye."
            : "For future designs, we’re considering a rosette in champagne-gold metallic thread on a reinforced fabric tab. This proposed detail isn’t included with this veil."}</p>
          <Link href="/#signature" className="inline-block mt-2 text-burgundy underline underline-offset-4">
            {es ? "Ver la propuesta de la roseta" : "Explore the proposed rosette"}
          </Link>
        </div>
      </div>
    </section>
  );
}
