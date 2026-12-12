import { getLocale } from "@/lib/i18n";
import { OG_CONTENT_TYPE, OG_SIZE, shareImage } from "@/lib/og";

export const alt = "Lace by La Luz · The giving report · Informe de entregas";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const es = await getLocale(params) === "es";
  return shareImage({
    label: "Lace by La Luz",
    title: es ? "Informe de entregas" : "The giving report",
    caption: es ? "Cómo registramos cada velo que regalamos" : "How we document each gift of lace",
    image: "/images/story/giving.webp",
  });
}
