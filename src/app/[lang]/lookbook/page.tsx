import Link from "@/components/StoreLink";
import JsonLd from "@/components/JsonLd";
import { getLocale, type LocaleParams } from "@/lib/i18n";
import { listProducts } from "@/lib/lace/queries";
import { studyFor } from "@/lib/veil-images";
import { remainingUnits } from "@/lib/storefront-catalog";
import { breadcrumbs, pageMetadata } from "@/lib/seo";
import Book from "./Book";
import s from "./Lookbook.module.css";

type Props = { params: LocaleParams; searchParams?: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  return pageMetadata("/lookbook", lang === "es" ? "Catálogo de velos de encaje" : "Lace Veil Lookbook",
    lang === "es" ? "Explora las chalinas de largo medio de Lace by La Luz. Compara la caída y el bordado, cambia de tono y elige el velo que más te guste."
      : "Browse the Lace by La Luz lookbook. Compare shoulder-length chalinas, inspect the embroidery and choose a shade for your church veil.",
    "/lookbook/opengraph-image", lang);
}

export default async function Lookbook({ params, searchParams }: Props) {
  const [lang, catalog, query] = await Promise.all([getLocale(params), listProducts(), searchParams]);
  const es = lang === "es";
  const products = catalog.filter(item => studyFor(item.slug) && item.variants.some(v => remainingUnits(v, 0)));
  const initial = Math.max(0, products.findIndex(item => item.slug === query?.look));
  const shade = typeof query?.color === "string" ? query.color : undefined;

  return (
    <div className={s.book}>
      <JsonLd data={breadcrumbs([[es ? "Catálogo" : "Lookbook", "/lookbook"]], lang)} />
      <header>
        <h1>{es ? <>El <em>catálogo</em></> : <>The <em>lookbook</em></>}</h1>
        <p>{es ? "Chalinas de largo medio" : "Shoulder-length chalinas"}</p>
        <Link className="studio-link" href="/shop">{es ? "Ver la tienda" : "Shop all veils"}</Link>
      </header>
      {products.length > 0 ? (
        <Book key={JSON.stringify([initial, shade])} products={products} initial={initial} color={shade} lang={lang} />
      ) : (
        <p>{es ? "Por ahora no hay modelos disponibles en el catálogo ilustrado." : "No illustrated styles are available at the moment."}</p>
      )}
      <nav className={s.end} aria-label={es ? "Explora el taller" : "Explore the studio"}>
        <Link href="/craft"><span>{es ? "El oficio" : "Craft"}</span>{es ? "Cómo se hace un velo" : "The making of a veil"}</Link>
        <Link href="/design"><span>{es ? "Colección Viajera" : "Traveler Collection"}</span>{es ? "Diseña tu chalina" : "Design your chalina"}</Link>
        <Link href="/gift"><span>{es ? "Papelería" : "Stationery"}</span>{es ? "Crea una dedicatoria" : "Make a dedication"}</Link>
      </nav>
    </div>
  );
}
