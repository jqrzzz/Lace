"use client";

import Image from "next/image";
import { useState } from "react";
import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import { collectionName, displayPrice } from "@/lib/catalog-i18n";
import { collectionStory, formatRange, TRAVELER_PRICE } from "@/lib/collections";
import type { Product } from "@/lib/products";
import { lines, linePrices } from "./catalog";
import styles from "./Collections.module.css";

const swatches = {
  Essentials: "/images/shop/luz-detail.webp",
  Signature: "/images/shop/rosa-detail.webp",
  Limited: "/images/shop/esperanza-detail.webp",
  Traveler: "/images/traveler/guadalajara.webp",
};

const index = [...lines, "Traveler"] as const;
type Line = (typeof index)[number];

const notes = {
  Essentials: { en: "A fine white edge", es: "Una orilla en blanco" },
  Signature: { en: "Petals in blush", es: "Pétalos en rosa" },
  Limited: { en: "Golden embroidery", es: "Bordado dorado" },
  Traveler: { en: "Preview · Guadalajara", es: "Avance · Guadalajara" },
};

export default function CollectionIndex({ products, selected }: { products: Product[]; selected: string }) {
  const lang = useLocale();
  const es = lang === "es";
  const [preview, setPreview] = useState<Line>();
  const line = preview ?? index.find(entry => entry === selected) ?? "Signature";

  return (
    <>
      <header className={styles.cover}>
        <div className={styles.art} aria-hidden="true">
          {index.map(entry => (
            <Image key={entry} src={swatches[entry]} data-active={entry === line} alt="" fill unoptimized
              fetchPriority={line === entry ? "high" : "low"} loading="eager" />
          ))}
        </div>
        <div className={"studio-width " + styles.intro}>
          <p>{es ? "Guadalajara · Encaje de Bali" : "Guadalajara · Bali lace"}</p>
          <h1>{es ? <>Chalinas <em>cortas</em></> : <>Short lace <em>chalinas</em></>}</h1>
          <p>{es ? "La orilla enmarca tu rostro. El encaje cae justo arriba de los hombros."
            : "A soft edge frames the face. The lace falls just above the shoulders."}</p>
          <div>
            <a href="#shop-results">{es ? "Ver los modelos" : "Shop the collection"}</a>
            <Link href="/lookbook">{es ? "Explora el catálogo" : "Open the lookbook"}</Link>
          </div>
        </div>
        <span key={line} className={styles.caption}>
          <i>0{index.indexOf(line) + 1}</i> {notes[line][lang]}
        </span>
      </header>
      <nav className={"studio-width " + styles.lines} aria-label={es ? "Colecciones de velos" : "Veil collections"}
        onMouseLeave={() => setPreview(undefined)} onBlur={() => setPreview(undefined)}>
        {index.map(entry => {
          const traveler = entry === "Traveler";
          const name = traveler ? (es ? "Viajera" : "Traveler") : collectionName(entry, lang);
          const prices = linePrices(products, entry);
          const price = traveler ? displayPrice(TRAVELER_PRICE, lang) : prices.length
            ? formatRange(prices, lang) : es ? "No disponible" : "Unavailable";
          return (
            <Link
              key={entry}
              href={traveler ? "/traveler" : { pathname: "/shop", query: { collection: entry } }}
              scroll={traveler}
              onNavigate={traveler ? undefined : () => {
                document.getElementById("shop-results")?.scrollIntoView();
              }}
              onMouseEnter={() => setPreview(entry)}
              onFocus={() => setPreview(entry)}
              aria-current={selected === entry ? "page" : undefined}
              className={styles.line}
            >
              <span className={styles.swatch}>
                <Image src={swatches[entry]} fill unoptimized alt="" />
              </span>
              <span>
                <span className={styles.name}>{name}</span>
                <span className={styles.price}>
                  {traveler && (es ? "Estimado " : "Est. ")}{price}
                </span>
              </span>
              <span className="sr-only">{traveler && (es ? "Vista previa. " : "Preview only. ")}{collectionStory(entry, lang)}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
