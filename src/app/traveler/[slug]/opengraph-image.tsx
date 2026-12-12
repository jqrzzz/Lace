import { notFound } from "next/navigation";
import { OG_CONTENT_TYPE, OG_SIZE, shareImage } from "@/lib/og";
import { EDITIONS } from "@/lib/traveler";

export const alt = "A lace motif from the Lace by La Luz Traveler Collection";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const edition = EDITIONS.find(item => item.slug === slug);
  if (!edition) notFound();

  return shareImage({
    label: "Traveler Collection · " + edition.number,
    title: edition.city,
    caption: edition.motif + " · Design concept",
    image: edition.detail,
  });
}
