import { notFound } from "next/navigation";
import { getLocale } from "@/lib/i18n";
import { getPostBySlug } from "@/lib/journal";
import { OG_CONTENT_TYPE, OG_SIZE, shareImage } from "@/lib/og";

export const alt = "Lace by La Luz";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function Image({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { slug } = await params;
  const lang = await getLocale(params);
  const es = lang === "es";
  const post = getPostBySlug(slug, lang);
  if (!post) notFound();

  return shareImage({
    label: (es ? "Diario · " : "Journal · ") + post.genre,
    title: post.title,
    caption: (es ? "Por " : "By ") + post.author,
    image: post.cover,
    dark: true,
  });
}
