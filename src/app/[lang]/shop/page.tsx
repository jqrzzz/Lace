import { getLocale } from "@/lib/i18n";
import JsonLd from "@/components/JsonLd";
import { breadcrumbs, pageMetadata } from "@/lib/seo";
import { shopSchema } from "@/lib/product-seo";
import { listProducts } from "@/lib/lace/queries";
import ShopView from "./ShopView";

export const revalidate = 300;

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return pageMetadata(
    "/shop",
    es ? "Velos y mantillas de encaje para la iglesia" : "Shop Lace Church Veils and Mantillas",
    es ? "Compara velos de encaje por estilo, color y precio. Por cada velo que compres, destinamos otro para una hermana de la iglesia."
      : "Compare lace church veils by style, color and price. Each veil you buy helps provide another for a sister in a church community.",
    undefined, lang,
  );
}

export default async function ShopPage({ params }: Props) {
  const lang = await getLocale(params);
  // Give the catalog and its ItemList exactly the same featured order.
  const catalog = await listProducts();
  const products = [...catalog].sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
  const collections = Array.from(
    new Set(products.map((p) => p.collection).filter(Boolean)),
  );
  const styles = Array.from(
    new Set(products.map((p) => p.style).filter(Boolean)),
  );
  const colors = Array.from(new Set(products.flatMap(p => p.variants.map(v => v.color))));
  return (
    <>
      <JsonLd data={[breadcrumbs([[lang === "es" ? "Tienda" : "Shop", "/shop"]], lang), shopSchema(products, lang)]} />
      <ShopView
        products={products}
        collections={collections}
        styles={styles}
        colors={colors}
      />
    </>
  );
}
