import { getLocale } from "@/lib/i18n";
import { OG_CONTENT_TYPE, OG_SIZE, shareImage } from "@/lib/og";

export const alt = "Lace by La Luz · The lookbook · El catálogo";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const es = await getLocale(params) === "es";
  return shareImage({
    label: "Lace by La Luz",
    title: es ? "El catálogo" : "The lookbook",
    caption: es ? "Descubre el encaje y la caída, tono por tono" : "Explore the drape and the lace, shade by shade",
    image: "/images/shop/rosa-dusty-rose.webp",
  });
}
