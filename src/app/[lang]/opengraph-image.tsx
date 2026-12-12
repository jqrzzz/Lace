import { OG_CONTENT_TYPE, OG_SIZE, shareImage } from "@/lib/og";
import { getLocale, type LocaleParams } from "@/lib/i18n";

export const alt = "Lace by La Luz";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: LocaleParams }) {
  const es = (await getLocale(params)) === "es";
  return shareImage({
    label: "Guadalajara, México",
    title: es ? "Velos de encaje para la iglesia" : "Lace veils for worship",
    caption: es ? "Por cada velo, regalamos otro." : "For every veil sold, one is given.",
    image: "/images/story/generations.webp",
  });
}
