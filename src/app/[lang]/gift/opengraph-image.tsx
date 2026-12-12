import { getLocale } from "@/lib/i18n";
import { OG_CONTENT_TYPE, OG_SIZE, shareImage } from "@/lib/og";

export const alt = "Lace by La Luz · A gift in your words · Un regalo en tus palabras";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const es = await getLocale(params) === "es";
  return shareImage({
    label: "Lace by La Luz",
    title: es ? "Un regalo en tus palabras" : "A gift in your words",
    caption: es ? "Una tarjeta para acompañar tu velo" : "A keepsake card to go with your veil",
    image: "/images/craft/parcel.webp",
  });
}
