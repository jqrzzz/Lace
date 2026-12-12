import { notFound } from "next/navigation";
import { getLocale } from "@/lib/i18n";
import { OG_CONTENT_TYPE, OG_SIZE, shareImage } from "@/lib/og";
import { EDITIONS, localizeEdition } from "@/lib/traveler";

export const alt = "Lace by La Luz · Traveler Collection · Colección Viajera";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { slug } = await params;
  const design = EDITIONS.find(item => item.slug === slug);
  if (!design) notFound();

  const lang = await getLocale(params);
  const es = lang === "es";
  const edition = localizeEdition(design, lang);
  return shareImage({
    label: (es ? "Colección Viajera · " : "Traveler Collection · ") + edition.number,
    title: edition.city,
    caption: edition.motif + (es ? " · Diseño en desarrollo" : " · Design concept"),
    image: edition.detail,
  });
}
