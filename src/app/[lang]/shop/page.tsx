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
    es ? "Chalinas de largo medio para la iglesia" : "Shop Shoulder-Length Lace Chalinas",
    es ? "Compara chalinas de encaje a los hombros por estilo, color y precio. Por cada velo que compres, destinamos otro para una hermana de la iglesia."
      : "Compare shoulder-length lace chalinas for church by style, color and price. Each veil you buy helps provide another for a sister in a church community.",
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
