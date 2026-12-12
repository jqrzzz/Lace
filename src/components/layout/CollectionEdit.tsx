import Image from "next/image";
import Link from "@/components/StoreLink";
import { linePrices, lines } from "@/components/shop/catalog";
import HemStudy from "@/components/traveler/HemStudy";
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
              <Image fill unoptimized src={portraits[line]} alt="" />
              <div>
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

export function Signature({ lang }: { lang: Locale }) {
  const es = lang === "es";
  return (
    <section id="signature" className={s.signature} aria-labelledby="signature-title">
      <div>
        <div className={s.text}>
          <p className="studio-kicker">{es ? "En desarrollo · Nuestro sello" : "In development · Our signature"}</p>
          <h2 id="signature-title">{es ? <>Un destello <em>en el borde</em></> : <>A glint of gold <em>at the edge</em></>}</h2>
          <p>{es
            ? "Los doce pétalos de nuestra roseta caben en una pequeña etiqueta de tela reforzada. La idea es coserla cerca del dobladillo para que el hilo metálico de tono champaña capte la luz al moverte."
            : "The twelve petals of our rosette fit on a tiny reinforced fabric tab. We plan to sew it near the hem so the champagne-gold thread catches the light as you move."}</p>
          <p>{es
            ? "En las chalinas viajeras, un bordado aparte reúne el nombre de la ciudad y su símbolo. Ambos acabados están en fase de diseño."
            : "On Traveler chalinas, a separate line of embroidery pairs a city name with its symbol. Both finishes are design previews."}</p>
          <Link className="studio-link mr-6" href="/craft#rosette">{es ? "Ver la roseta en movimiento" : "See the rosette in motion"}</Link>
          <Link className="studio-link" href="/design">{es ? "Probar un bordado de tu ciudad" : "Try a city embroidery"}</Link>
        </div>
        <HemStudy lang={lang} />
      </div>
    </section>
  );
}
