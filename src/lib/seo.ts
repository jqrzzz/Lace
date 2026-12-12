import type { Metadata } from "next";

export const brandName = "Lace by La Luz";
const defaultOrigin = "https://lacebylaluz.com";

// One public origin for crawlers, canonical links, sharing and structured data.
// Ignore request headers, which may contain a preview or proxy hostname.
export function publicOrigin(value = process.env.NEXT_PUBLIC_SITE_URL): string {
  try {
    const url = new URL(value ?? "");
    if (url.protocol === "https:" && !url.username && !url.password &&
        !url.port && !url.search && !url.hash && url.pathname === "/" &&
        url.hostname !== "localhost" && !url.hostname.endsWith(".invalid")) return url.origin;
  } catch { /* Use the published store domain when a preview has no origin. */ }
  return defaultOrigin;
}

export function absoluteUrl(path: string): string {
  const origin = publicOrigin();
  const url = new URL(path, origin);
  if (url.origin !== origin || url.username || url.password) throw new Error("Expected a store URL.");
  return url.href;
}

export function pageMetadata(path: string, title: string, description: string, image = "/opengraph-image"): Metadata {
  const url = absoluteUrl(path);
  const shareTitle = title.includes(brandName) ? title : title + " | " + brandName;
  const images = [{ url: absoluteUrl(image), alt: shareTitle }];
  return {
    title: { absolute: shareTitle }, description, alternates: { canonical: url },
    openGraph: { title: shareTitle, description, siteName: brandName, url, type: "website", locale: "en_US", images },
    twitter: { card: "summary_large_image", title: shareTitle, description, images },
  };
}

export function privateMetadata(title: string): Metadata {
  return { title, robots: { index: false, follow: false, nocache: true } };
}

export function breadcrumbs(items: ReadonlyArray<readonly [string, string]>) {
  return {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [["Home", "/"], ...items].map(([name, path], index) => ({
      "@type": "ListItem", position: index + 1, name, item: absoluteUrl(path),
    })),
  };
}

export function siteIdentity() {
  const url = absoluteUrl("/");
  const organizationId = url + "#organization";
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "OnlineStore", "@id": organizationId, name: brandName, url,
        logo: absoluteUrl("/brand/lace-by-la-luz.svg"), email: "hello@lacebylaluz.com",
        description: "Hand-finished lace veils for church. For every veil purchased, the studio sets aside one veil to give.",
      },
      {
        "@type": "WebSite", "@id": url + "#website", name: brandName, url,
        inLanguage: "en-US", publisher: { "@id": organizationId },
      },
    ],
  };
}
