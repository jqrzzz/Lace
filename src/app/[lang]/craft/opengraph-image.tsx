import { getLocale } from "@/lib/i18n";
import { OG_CONTENT_TYPE, OG_SIZE, shareImage } from "@/lib/og";

export const alt = "Lace by La Luz · The making of a veil · El arte de hacer un velo";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const es = await getLocale(params) === "es";
  return shareImage({
    label: "Lace by La Luz",
    title: es ? "El arte de hacer un velo" : "The making of a veil",
    caption: es ? "Cuatro etapas en nuestro taller de Guadalajara" : "Four chapters in our Guadalajara workshop",
    image: "/images/pendant/gold.webp",
  });
}
