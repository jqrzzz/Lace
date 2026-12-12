import { cache } from "react";
import { notFound } from "next/navigation";
import JsonLd from "@/components/JsonLd";
import { getProductBySlug, listProducts } from "@/lib/lace/queries";
import { productMetadata, productPath, productSchema } from "@/lib/product-seo";
import { breadcrumbs } from "@/lib/seo";
import ProductView from "./ProductView";

export const revalidate = 300;

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ color?: string | string[] }>;
}

// Render the head and visible detail from the same catalog snapshot.
const readProduct = cache(async (slug: string) => {
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  return product;
});

export async function generateMetadata({ params }: PageProps) {
  return productMetadata(await readProduct((await params).slug));
}

export default async function ProductPage({ params, searchParams }: PageProps) {
  const product = await readProduct((await params).slug);
  const [all, schema, query] = await Promise.all([listProducts(), productSchema(product), searchParams]);
  const color = Array.isArray(query.color) ? query.color[0] : query.color;
  const related = all.filter((p) => p.id !== product.id).slice(0, 3);
  return (
    <>
      <JsonLd data={[breadcrumbs([["Shop", "/shop"], [product.name, productPath(product)]]), schema]} />
      <ProductView key={color} product={product} related={related} color={color} />
    </>
  );
}
