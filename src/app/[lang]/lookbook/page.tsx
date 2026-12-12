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
    lang === "es" ? "Recorre los velos de Lace by La Luz. Compara la caída y el bordado, cambia de tono y elige el velo que más te guste."
      : "Browse the Lace by La Luz lookbook. Compare the full drape and close-up embroidery, try a shade and shop each illustrated church veil.",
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
        <Link className="studio-link" href="/shop">{es ? "Ver la tienda" : "Shop all veils"}</Link>
      </header>
      {products.length > 0 ? (
        <Book key={JSON.stringify([initial, shade])} products={products} initial={initial} color={shade} lang={lang} />
      ) : (
        <p>{es ? "Por ahora no hay modelos disponibles en el catálogo ilustrado." : "No illustrated styles are available at the moment."}</p>
      )}
      <div className={s.end}>
        <Link href="/craft">{es ? "Cómo se hace un velo" : "The making of a veil"}</Link>
        <Link href="/design">{es ? "Diseña tu chalina" : "Design your chalina"}</Link>
        <Link href="/gift">{es ? "Crea una dedicatoria" : "Make a dedication"}</Link>
      </div>
    </div>
  );
}
