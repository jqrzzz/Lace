import { OG_CONTENT_TYPE, OG_SIZE, shareImage } from "@/lib/og";
import { EDITIONS } from "@/lib/traveler";

export const alt = "Lace by La Luz Traveler Collection, gold embroidery on ivory lace";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return shareImage({
    label: "Veils of the world",
    title: "The Traveler Collection",
    caption: "Four cities in gold thread · Design previews",
    image: EDITIONS[0].detail,
  });
}
