import { cache } from "react";
import { notFound } from "next/navigation";
import JsonLd from "@/components/JsonLd";
import { productName } from "@/lib/catalog-i18n";
import { getLocale } from "@/lib/i18n";
import { getProductBySlug, listProducts } from "@/lib/lace/queries";
import { productMetadata, productPath, productSchema } from "@/lib/product-seo";
import { breadcrumbs } from "@/lib/seo";
import ProductView from "./ProductView";

export const revalidate = 300;

interface PageProps {
  params: Promise<{ lang: string; slug: string }>;
  searchParams: Promise<{ color?: string | string[] }>;
}

// Render the head and visible detail from the same catalog snapshot.
const readProduct = cache(async (slug: string) => {
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  return product;
});

export async function generateMetadata({ params }: PageProps) {
  const lang = await getLocale(params);
  return productMetadata(await readProduct((await params).slug), lang);
}

export default async function ProductPage({ params, searchParams }: PageProps) {
  const lang = await getLocale(params);
  const product = await readProduct((await params).slug);
  const [all, schema, query] = await Promise.all([listProducts(), productSchema(product, lang), searchParams]);
  const color = Array.isArray(query.color) ? query.color[0] : query.color;
  const related = all.filter((p) => p.id !== product.id).slice(0, 3);
  return (
    <>
      <JsonLd data={[breadcrumbs([[lang === "es" ? "Tienda" : "Shop", "/shop"], [productName(product.name, lang), productPath(product)]], lang), schema]} />
      <ProductView key={color} product={product} related={related} color={color} />
    </>
  );
}
