import { notFound } from "next/navigation";
import { productPortraitPath } from "@/components/shop/ProductPortrait";
import { getProductBySlug } from "@/lib/lace/queries";
import { OG_CONTENT_TYPE, OG_SIZE, shareImage } from "@/lib/og";

export const alt = "A veil design from Lace by La Luz";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const image = productPortraitPath(product.slug);
  return shareImage({
    label: product.collection + " Collection",
    title: product.name,
    caption: [product.style, image && "Concept illustration"].filter(Boolean).join(" · "),
    image,
  });
}
