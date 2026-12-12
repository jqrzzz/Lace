"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import { collectionName, colorName, styleName } from "@/lib/catalog-i18n";
import ProductCard from "@/components/shop/ProductCard";
import VeilGuide from "@/components/shop/VeilGuide";
import { track } from "@/lib/analytics";
import { remainingUnits } from "@/lib/storefront-catalog";
import type { Product } from "@/lib/products";

interface ShopViewProps {
  products: Product[];
  collections: string[];
  styles: string[];
  colors: string[];
}

const link = "text-sm text-burgundy underline underline-offset-[6px] decoration-burgundy/40 hover:decoration-current";
const select = "block min-w-0 w-full py-3 text-sm bg-ivory text-ink cursor-pointer";

export default function ShopView(props: ShopViewProps) {
  const es = useLocale() === "es";
  const available = props.products.filter(p => p.variants.some(v => remainingUnits(v, 0) > 0));
  return (
    <div className="studio-width py-8 sm:py-14 text-ink wrap-anywhere">
      <div className="flex flex-wrap gap-x-8 gap-y-4 items-end justify-between mb-7 sm:mb-10">
        <div>
          <h1 className="text-[clamp(3rem,5vw,5rem)] tracking-tight leading-none">{es ? "Velos de" : "Lace"} <em className="text-burgundy">{es ? "encaje" : "veils"}</em></h1>
          <p className="mt-3 text-sm text-warm-gray leading-relaxed max-w-lg">
            {es ? "Velos para la iglesia con acabados a mano en Guadalajara, desde sencillos bordes festoneados hasta mantillas de encaje floral."
              : "Church veils finished by hand in Guadalajara, from simple scalloped edges to floral mantillas."}
          </p>
        </div>
        {available.length > 0 && (
          <a className={link + " py-2"} href="#veil-guide">{es ? "Encuentra tu estilo con la guía de velos" : "Find a style with the veil guide"}</a>
        )}
      </div>
      {/* Render every catalog link in the initial HTML, including for readers without JavaScript. */}
      <Suspense fallback={<Catalog {...props} params={new URLSearchParams()} />}>
        <FilteredCatalog {...props} />
      </Suspense>

      {available.length > 0 && <VeilGuide products={available} />}

      <section className="grid gap-6 sm:grid-cols-2 sm:gap-10 items-center mt-14 mb-4">
        <Image
          src="/images/traveler/guadalajara.webp" alt={es ? "Ilustración del bordado dorado del velo Guadalajara" : "Concept illustration of the Guadalajara veil’s gold embroidery"}
          width={720} height={440} sizes="(min-width: 640px) 44vw, 90vw"
          className="object-cover w-full aspect-[16/9] sm:aspect-[3/2] lg:aspect-[16/9]"
        />
        <div className="sm:px-4 lg:px-10">
          <p className="studio-kicker mb-3">{es ? "Avance de diseños" : "Design preview"}</p>
          <h2 className="text-[clamp(2rem,3vw,3.4rem)] leading-tight tracking-tight">{es ? "Colección" : "The Traveler"} <em className="text-burgundy">{es ? "Viajera" : "Collection"}</em></h2>
          <p className="my-4 max-w-md text-sm leading-relaxed text-warm-gray">
            {es ? "Conoce cuatro diseños en desarrollo. Cada uno lleva un pequeño bordado inspirado en una comunidad de la iglesia."
              : "Meet four designs in development. Each carries a small embroidered motif inspired by a church community."}
          </p>
          <Link className={link} href="/traveler">{es ? "Explora los destinos" : "Explore the destinations"}</Link>
        </div>
      </section>
    </div>
  );
}

function FilteredCatalog(props: ShopViewProps) {
  const params = useSearchParams();
  return <Catalog {...props} params={params} />;
}

const filters = ["collection", "style", "color"] as const;
type Filter = typeof filters[number];

function Catalog({ products, collections, styles, colors, params }: ShopViewProps & { params: URLSearchParams }) {
  const lang = useLocale();
  const es = lang === "es";
  const options = {
    collection: { name: es ? "colección" : "collection", all: es ? "Colecciones" : "All collections", values: collections, label: collectionName },
    style: { name: es ? "estilo" : "style", all: es ? "Estilos" : "All styles", values: styles, label: styleName },
    color: { name: "color", all: es ? "Colores" : "All colors", values: colors, label: colorName },
  };
  const selected = (key: Filter) => {
    const value = params.get(key) ?? "";
    return options[key].values.includes(value) ? value : "";
  };
  const collection = selected("collection");
  const style = selected("style");
  const color = selected("color");
  const sort = params.get("sort");
  const sorted = products.filter(p => (!collection || p.collection === collection)
    && (!style || p.style === style)
    && (!color || p.variants.some(v => remainingUnits(v, 0) > 0 && v.color === color)));
  if (sort === "price-low") sorted.sort((a, b) => a.price - b.price);
  else if (sort === "price-high") sorted.sort((a, b) => b.price - a.price);

  // Keep combined choices in the URL so Back from a product restores the same selection.
  function change(key: Filter | "sort" | "all", value = "") {
    const url = new URL(window.location.href);
    if (key === "all") {
      for (const name of filters) url.searchParams.delete(name);
    } else if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
    window.history.replaceState(null, "", url);
    track("select_filter", { filter_type: key, filter_value: value || "all" });
  }

  return (
    <section aria-labelledby="catalog-title">
      <h2 className="sr-only" id="catalog-title">{es ? "Catálogo de velos" : "Shop catalog"}</h2>
      <div className="grid grid-cols-2 gap-x-6 sm:grid-cols-4 sm:gap-10 lg:gap-16 items-center border-y border-border py-1">
        {filters.map(key => (
          <select
            key={key}
            className={select}
            aria-label={(es ? "Filtrar por " : "Filter by ") + options[key].name}
            value={selected(key)}
            onChange={event => change(key, event.target.value)}
          >
            <option value="">{options[key].all}</option>
            {options[key].values.map(v => <option key={v} value={v}>{options[key].label(v, lang)}</option>)}
          </select>
        ))}
        <select
          className={select}
          aria-label={es ? "Ordenar velos" : "Sort veils"}
          value={sort === "price-low" || sort === "price-high" ? sort : ""}
          onChange={event => change("sort", event.target.value)}
        >
          <option value="">{es ? "Destacados" : "Featured"}</option>
          <option value="price-low">{es ? "Menor precio" : "Lowest price"}</option>
          <option value="price-high">{es ? "Mayor precio" : "Highest price"}</option>
        </select>
      </div>

      <div className="my-4 flex items-center flex-wrap gap-x-5 gap-y-2 text-xs text-warm-gray">
        <p role="status">{sorted.length} {es ? "velo" : "veil"}{sorted.length !== 1 && "s"}{color && (es ? " en " : " in ") + colorName(color, lang)}</p>
        {(collection || style || color) && (
          <button className="underline underline-offset-4 py-1 text-burgundy" onClick={() => change("all")}>{es ? "Quitar filtros" : "Clear filters"}</button>
        )}
        <p className="sm:ml-auto">{es ? "Las ilustraciones muestran la caída del velo. El encaje y los colores pueden variar." : "Illustrations show the drape. Lace and colors may vary."}</p>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
        {sorted.map(product => (
          <ProductCard key={JSON.stringify([product.id, color])} product={product} color={color || undefined} />
        ))}
      </div>

      {!sorted.length && (
        <div className="py-16 text-center">
          <h2 className="text-4xl">{products.length
            ? es ? "No hay velos con esos filtros" : "No matching veils"
            : es ? "La colección no está disponible" : "The collection is unavailable"}</h2>
          {products.length ? (
            <button onClick={() => change("all")} className="studio-button mt-5">{es ? "Ver todos los velos" : "View all veils"}</button>
          ) : <Link href="/contact" className={link + " inline-block mt-4"}>{es ? "Consulta la disponibilidad" : "Ask about availability"}</Link>}
        </div>
      )}
    </section>
  );
}
