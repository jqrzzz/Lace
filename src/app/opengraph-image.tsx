import { OG_CONTENT_TYPE, OG_SIZE, shareImage } from "@/lib/og";
import { EDITIONS } from "@/lib/traveler";

export const alt = "Lace by La Luz — lace veils for worship";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return shareImage({
    label: "Guadalajara, México",
    title: "Lace veils for worship",
    caption: "For every veil sold, one is given.",
    image: EDITIONS[0].portrait,
  });
}
