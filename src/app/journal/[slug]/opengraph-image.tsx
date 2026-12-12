import { notFound } from "next/navigation";
import { getPostBySlug } from "@/lib/journal";
import { OG_CONTENT_TYPE, OG_SIZE, shareImage } from "@/lib/og";

export const alt = "An essay from the Lace by La Luz journal";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  return shareImage({
    label: "Journal · " + post.category,
    title: post.title,
    caption: "By " + post.author,
    image: post.cover,
    dark: true,
  });
}
