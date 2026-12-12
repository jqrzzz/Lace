import Image from "next/image";
import Link from "@/components/StoreLink";
import { linePrices, lines } from "@/components/shop/catalog";
import { collectionName } from "@/lib/catalog-i18n";
import { TRAVELER_PRICE, formatRange } from "@/lib/collections";
import type { Locale } from "@/lib/i18n";
import type { Product } from "@/lib/products";
import s from "./CollectionEdit.module.css";

const portraits = {
  Essentials: "/images/shop/luz-veil.webp",
  Signature: "/images/shop/rosa-dusty-rose.webp",
  Limited: "/images/shop/esperanza-warm-gold.webp",
  Traveler: "/images/traveler/nairobi-portrait.webp",
};

export function CollectionEdit({ products, lang }: { products: Product[]; lang: Locale }) {
  const es = lang === "es";
  const details = {
    Essentials: "luz-detail", Signature: "rosa-detail", Limited: "esperanza-detail", Traveler: "nairobi",
  };
  return (
    <section id="collections" className={s.edit} aria-labelledby="collection-title">
      <div className={s.heading}>
        <h2 id="collection-title">{es ? <>Las <em>colecciones</em></> : <>The <em>collections</em></>}</h2>
        <Link className="studio-link" href="/shop#veil-guide">{es ? "Ayúdame a elegir" : "Help me choose"}</Link>
      </div>
      <div className={s.covers}>
        {[...lines, "Traveler" as const].map(line => {
          const preview = line === "Traveler";
          const prices = preview ? [TRAVELER_PRICE] : linePrices(products, line);
          const title = preview ? es ? "Viajera" : "Traveler" : collectionName(line, lang);
          if (!prices.length && !products.some(item => item.collection === line)) return null;
          return (
            <Link key={line} href={preview ? "/traveler" : "/shop?collection=" + line} className={s.cover}>
              <div className={s.picture}>
                <Image fill unoptimized src={portraits[line]} alt="" />
                <Image fill unoptimized src={"/images/" + (preview ? "traveler/" : "shop/") + details[line] + ".webp"} alt="" />
              </div>
              <div className={s.line}>
                <h3>{title}</h3>
                <p>{preview && (es ? "Estimado · " : "Estimate · ")}{formatRange(prices, lang) || (es ? "Agotado" : "Sold out")}</p>
              </div>
            </Link>
          );
        })}
      </div>
      <div className={s.caption}>
        <span>{es ? "Ilustraciones de las colecciones" : "Collection illustrations"}</span>
        <Link href="/mission">{es ? "Por cada velo que compras, apartamos otro para una hermana." : "For each veil you buy, we set one aside for a sister."}</Link>
      </div>
    </section>
  );
}
