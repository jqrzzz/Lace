import { getLocale } from "@/lib/i18n";
import { OG_CONTENT_TYPE, OG_SIZE, shareImage } from "@/lib/og";
import { EDITIONS } from "@/lib/traveler";

export const alt = "Lace by La Luz · Traveler Collection · Colección Viajera";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const es = await getLocale(params) === "es";
  return shareImage({
    label: es ? "Velos del mundo" : "Veils of the world",
    title: es ? "Colección Viajera" : "The Traveler Collection",
    caption: es ? "Cuatro ciudades bordadas en oro · Avance" : "Four cities in gold thread · Design previews",
    image: EDITIONS[0].detail,
  });
}
