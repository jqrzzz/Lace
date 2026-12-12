import type { MetadataRoute } from "next";
import { EDITIONS } from "@/lib/traveler";
import { listProducts } from "@/lib/lace/queries";
import { JOURNAL_POSTS } from "@/lib/journal";
import { alternateUrls } from "@/lib/seo";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Omit lastmod when we have no real revision timestamp. Generating a
  // sitemap or changing stock does not mean every page was edited today.
  const paths = [
    "/", "/lookbook", "/craft", "/gift", "/design", "/impact", "/shop", "/traveler", "/traveler/contribute", ...EDITIONS.map(e => e.href),
    "/story", "/mission", "/journey", "/journal", "/centennial", "/founder", "/wholesale", "/press",
    "/faq", "/contact", "/returns", "/privacy", "/terms",
    ...(await listProducts()).map(p => "/product/" + encodeURIComponent(p.slug)),
    ...JOURNAL_POSTS.map(p => "/journal/" + encodeURIComponent(p.slug)),
  ];
  return [...new Set(paths)].flatMap(path => {
    const languages = alternateUrls(path);
    return [languages.en, languages.es].map(url => ({ url, alternates: { languages } }));
  });
}
