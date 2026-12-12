import { getLocale } from "@/lib/i18n";
import { OG_CONTENT_TYPE, OG_SIZE, shareImage } from "@/lib/og";

export const alt = "Lace by La Luz · Design a chalina · Diseña una chalina";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const es = await getLocale(params) === "es";
  return shareImage({
    label: "Lace by La Luz",
    title: es ? "Diseña una chalina" : "Design a chalina",
    caption: es ? "Elige un lugar, un símbolo y un hilo metálico" : "Try a place, a motif and a metallic thread",
    image: "/images/traveler/guadalajara.webp",
  });
}
