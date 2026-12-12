import { getLocale } from "@/lib/i18n";
import JsonLd from "@/components/JsonLd";
import { breadcrumbs, pageMetadata } from "@/lib/seo";
import { shopSchema } from "@/lib/product-seo";
import { listProducts } from "@/lib/lace/queries";
import { catalogResults } from "@/components/shop/catalog";
import ShopView from "./ShopView";

export const revalidate = 300;

type Props = {
  params: Promise<{ lang: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return pageMetadata(
    "/shop",
    es ? "Chalinas cortas y velos de encaje para la iglesia" : "Shop Short Lace Chalinas and Church Veils",
    es ? "Compara chalinas cortas de encaje por estilo, color y precio. Por cada velo que compres, destinamos otro para una hermana de la iglesia."
      : "Compare short lace chalinas for church by style, color and price. Each veil you buy helps provide another for a sister in a church community.",
    undefined, lang,
  );
}

export default async function ShopPage({ params, searchParams }: Props) {
  const [lang, products, query] = await Promise.all([getLocale(params), listProducts(), searchParams]);
  const { results } = catalogResults(products, {
    get(key: string) {
      const value = query?.[key];
      return (Array.isArray(value) ? value[0] : value) ?? null;
    },
  });
  return (
    <>
      <JsonLd data={[breadcrumbs([[lang === "es" ? "Tienda" : "Shop", "/shop"]], lang), shopSchema(results, lang)]} />
      <ShopView products={products} />
    </>
  );
}
