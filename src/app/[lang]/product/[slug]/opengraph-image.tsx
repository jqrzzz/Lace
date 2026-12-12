import { notFound } from "next/navigation";
import { getLocale } from "@/lib/i18n";
import { productCopy } from "@/lib/catalog-i18n";
import { productPortraitPath } from "@/lib/veil-images";
import { getProductBySlug } from "@/lib/lace/queries";
import { OG_CONTENT_TYPE, OG_SIZE, shareImage } from "@/lib/og";

export const alt = "Lace by La Luz";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const lang = await getLocale(params);
  const es = lang === "es";
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const image = productPortraitPath(product.slug);
  const copy = productCopy(product, lang);
  return shareImage({
    label: es ? copy.collection : copy.collection + " Collection",
    title: copy.name,
    caption: [copy.style, image && (es ? "Ilustración del diseño" : "Concept illustration")].filter(Boolean).join(" · "),
    image,
  });
}
