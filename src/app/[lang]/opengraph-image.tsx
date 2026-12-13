import { OG_CONTENT_TYPE, OG_SIZE, shareImage } from "@/lib/og";
import { getLocale, type LocaleParams } from "@/lib/i18n";

export const alt = "Lace by La Luz";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: LocaleParams }) {
  const es = (await getLocale(params)) === "es";
  return shareImage({
    label: "Guadalajara, México",
    title: es ? "Chalinas de largo medio" : "Shoulder-length chalinas",
    caption: es ? "Una para ti, otra para una hermana." : "One for you, one set aside for a sister.",
    image: "/images/craft/light.webp",
  });
}
