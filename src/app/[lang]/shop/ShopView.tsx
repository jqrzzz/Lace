"use client";

import { useSearchParams } from "next/navigation";
import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import { collectionName, colorName, styleName } from "@/lib/catalog-i18n";
import ProductCard from "@/components/shop/ProductCard";
import VeilGuide from "@/components/shop/VeilGuide";
import { track } from "@/lib/analytics";
import CollectionIndex from "@/components/shop/CollectionIndex";
import { available, catalogResults, filters, searchShade, type Filter } from "@/components/shop/catalog";
import { collectionStory } from "@/lib/collections";
import { localize } from "@/lib/i18n";
import type { Product } from "@/lib/products";

interface ShopViewProps {
  products: Product[];
}

const link = "text-sm text-burgundy underline underline-offset-[6px] decoration-burgundy/40 hover:decoration-current";
const select = "block min-w-0 w-full py-3 text-sm bg-ivory text-ink cursor-pointer";

export default function ShopView({ products }: ShopViewProps) {
  const guideItems = products.filter(available);
  const catalog = catalogResults(products, useSearchParams());
  return (
    <div className="text-ink wrap-anywhere">
      <CollectionIndex products={products} selected={catalog.collection} />
      <div className="studio-width pb-16">
        <Catalog catalog={catalog} hasProducts={products.length > 0} withGuide={guideItems.length > 0} />
        {guideItems.length > 0 && <VeilGuide products={guideItems} />}
      </div>
    </div>
  );
}

function Catalog({ catalog, hasProducts, withGuide }: { catalog: ReturnType<typeof catalogResults>; hasProducts: boolean; withGuide: boolean }) {
  const lang = useLocale();
  const es = lang === "es";
  const { options, selected, collection, style, color, sort, q, results } = catalog;
  const labels = {
    collection: { name: es ? "colección" : "collection", all: es ? "Colecciones" : "All collections", label: collectionName },
    style: { name: es ? "estilo" : "style", all: es ? "Estilos" : "All styles", label: styleName },
    color: { name: "color", all: es ? "Colores" : "All colors", label: colorName },
  };
  const filtered = collection || style || color || q;
  const title = collection ? collectionName(collection, lang)
    : filtered ? (es ? "Resultados" : "Results") : (es ? "Todos los velos" : "All veils");

  // Keep combined choices in the URL so Back from a product restores the same selection.
  function change(key: Filter | "q" | "sort" | "all", value = "") {
    const url = new URL(window.location.href);
    if (key === "all") {
      for (const name of [...filters, "q"]) url.searchParams.delete(name);
    } else if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
    window.history.replaceState(null, "", url);
    if (key !== "q") track("select_filter", { filter_type: key, filter_value: value || "all" });
  }

  return (
    <section className="scroll-mt-24" id="shop-results" aria-label={es ? "Catálogo de velos" : "Shop catalog"}>
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2 mb-4">
        <h2 className="text-[clamp(2.35rem,3.8vw,4rem)] leading-none tracking-tight">{title}</h2>
        {filtered && (
          <button className="underline underline-offset-4 py-1 text-sm text-burgundy" onClick={() => change("all")}>
            {es ? "Quitar filtros" : "Clear filters"}
          </button>
        )}
        {withGuide && <a className={link + " sm:ml-auto py-2"} href="#veil-guide">
          {es ? "Encuentra tu estilo con la guía de velos" : "Find a style with the veil guide"}
        </a>}
        {collection && <p className="w-full text-sm text-warm-gray">{collectionStory(collection, lang)}</p>}
      </div>
      <div className="grid grid-cols-2 gap-x-6 sm:grid-cols-4 sm:gap-x-8 lg:grid-cols-6 lg:gap-x-12 items-center border-y border-border py-1">
        <form role="search" action={localize("/shop", lang)} method="get"
          className="col-span-2 flex items-center gap-2 border-b border-border sm:col-span-4 lg:col-span-2 lg:border-b-0"
          onSubmit={event => {
            event.preventDefault();
            change("q", String(new FormData(event.currentTarget).get("q") ?? "").trim());
          }}>
          {filters.map(key => selected(key) && <input key={key} type="hidden" name={key} value={selected(key)} />)}
          {sort && <input type="hidden" name="sort" value={sort} />}
          <input key={q} name="q" type="search" maxLength={100} defaultValue={q}
            placeholder={es ? "Nombre, estilo o color" : "Name, style or color"}
            aria-label={es ? "Buscar velos" : "Search veils"} className="w-full min-w-0 bg-transparent text-base lg:text-sm py-3"
            onChange={event => { if (q && !event.target.value) change("q"); }} />
          <button className="shrink-0 py-3 text-sm text-burgundy underline underline-offset-4">{es ? "Buscar" : "Search"}</button>
        </form>
        {filters.map(key => (
          <select
            key={key}
            className={select}
            aria-label={(es ? "Filtrar por " : "Filter by ") + labels[key].name}
            value={selected(key)}
            onChange={event => change(key, event.target.value)}
          >
            <option value="">{labels[key].all}</option>
            {options[key].map(v => <option key={v} value={v}>{labels[key].label(v, lang)}</option>)}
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
        <p role="status">{results.length} {es ? (results.length === 1 ? "velo" : "velos") : (results.length === 1 ? "veil" : "veils")}{color && (es ? " en " : " in ") + colorName(color, lang)}</p>
        <p className="sm:ml-auto">{es ? "Imágenes ilustrativas. Los tonos pueden variar. El dije es una propuesta y no está incluido." : "Illustrations only. Colors may vary. The proposed pendant is not included."}</p>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
        {results.map(product => {
          const shade = color || searchShade(product, q);
          return <ProductCard key={JSON.stringify([product.id, shade])} product={product} color={shade} />;
        })}
      </div>

      {results.length > 0 && (
        <p className="mt-8 text-center text-[13px] text-warm-gray">
          {es ? "El precio varía según la cantidad de encaje, los acabados a mano y el bordado."
            : "Prices vary with the amount of lace, hand finishing and embroidery."}
        </p>
      )}

      {!results.length && (
        <div className="py-16 text-center">
          <h2 className="text-4xl">{hasProducts
            ? es ? "No hay velos con esos filtros" : "No matching veils"
            : es ? "La colección no está disponible" : "The collection is unavailable"}</h2>
          {hasProducts ? (
            <button onClick={() => change("all")} className="studio-button mt-5">{es ? "Ver todos los velos" : "View all veils"}</button>
          ) : <Link href="/contact" className={link + " inline-block mt-4"}>{es ? "Consulta la disponibilidad" : "Ask about availability"}</Link>}
        </div>
      )}
    </section>
  );
}
