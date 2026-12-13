import { OG_CONTENT_TYPE, OG_SIZE, shareImage } from "@/lib/og";

export const alt = "Lace by La Luz — lace veils for worship";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return shareImage({
    label: "Guadalajara, México",
    title: "Shoulder-length chalinas",
    caption: "One for you, one set aside for a sister.",
    image: "/images/craft/light.webp",
  });
}
