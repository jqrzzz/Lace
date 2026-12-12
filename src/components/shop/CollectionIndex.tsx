"use client";

import Image from "next/image";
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

const mobileNotes = {
  Essentials: { en: "Clean-edged lace", es: "Borde sencillo" },
  Signature: { en: "Scallops and flowers", es: "Ondas y flores" },
  Limited: { en: "Gold-toned thread", es: "Hilo dorado" },
  Traveler: { en: "Embroidery preview", es: "Vista previa" },
};

export default function CollectionIndex({ products, selected }: { products: Product[]; selected: string }) {
  const lang = useLocale();
  const es = lang === "es";
  return (
    <nav className={styles.lines} aria-label={es ? "Colecciones de velos" : "Veil collections"}>
      {[...lines, "Traveler" as const].map(line => {
        const preview = line === "Traveler";
        const name = preview ? (es ? "Viajera" : "Traveler") : collectionName(line, lang);
        const prices = linePrices(products, line);
        const price = preview ? displayPrice(TRAVELER_PRICE, lang) : prices.length
          ? formatRange(prices, lang) : es ? "No disponible" : "Unavailable";
        return (
          <Link
            key={line}
            href={preview ? "/traveler" : { pathname: "/shop", query: { collection: line } }}
            scroll={preview}
            onNavigate={preview ? undefined : () => {
              if (window.matchMedia("(max-width: 960px)").matches) {
                document.getElementById("shop-results")?.scrollIntoView();
              }
            }}
            aria-current={selected === line ? "page" : undefined}
            className={styles.line}
          >
            <span className={styles.swatch}>
              <Image src={swatches[line]} fill alt="" sizes="(max-width: 699px) 44vw, (min-width: 1650px) 350px, 22vw" />
            </span>
            <span className={styles.lineHead}>
              <span className={styles.name}>{name}</span>
              <span className={styles.price}>
                {preview && (es ? "Estimado " : "Est. ")}{price}
              </span>
            </span>
            <span className={styles.summary}>{mobileNotes[line][lang]}</span>
            <span className={styles.description}>
              {preview && <strong>{es ? "Vista previa." : "Preview only."} </strong>}
              {collectionStory(line, lang)}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
