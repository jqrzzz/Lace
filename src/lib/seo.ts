import { localize, type Locale } from "./i18n";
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

export function alternateUrls(path: string) {
  const en = absoluteUrl(path);
  return { en, es: absoluteUrl(localize(path, "es")), "x-default": en };
}

export function pageMetadata(path: string, title: string, description: string, image = "/opengraph-image", lang: Locale = "en"): Metadata {
  const languages = alternateUrls(path);
  const url = languages[lang];
  const shareTitle = title.includes(brandName) ? title : title + " | " + brandName;
  const images = [{ url: absoluteUrl(localize(image, lang)), alt: shareTitle }];
  return {
    title: { absolute: shareTitle }, description, alternates: { canonical: url, languages },
    openGraph: { title: shareTitle, description, siteName: brandName, url, type: "website", locale: lang === "es" ? "es_MX" : "en_US", alternateLocale: lang === "es" ? "en_US" : "es_MX", images },
    twitter: { card: "summary_large_image", title: shareTitle, description, images },
  };
}

export function privateMetadata(title: string): Metadata {
  return { title, robots: { index: false, follow: false, nocache: true } };
}

export function breadcrumbs(items: ReadonlyArray<readonly [string, string]>, lang: Locale = "en") {
  return {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [[lang === "es" ? "Inicio" : "Home", "/"], ...items].map(([name, path], index) => ({
      "@type": "ListItem", position: index + 1, name, item: absoluteUrl(localize(path, lang)),
    })),
  };
}

export function siteIdentity(lang: Locale = "en") {
  const url = absoluteUrl("/");
  const organizationId = url + "#organization";
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "OnlineStore", "@id": organizationId, name: brandName, url,
        logo: absoluteUrl("/brand/lace-by-la-luz.svg"), email: "hello@lacebylaluz.com",
        description: lang === "es" ? "Velos de encaje terminados a mano en Guadalajara. Por cada velo que compras, apartamos otro para regalar." : "Hand-finished lace veils for church. For every veil purchased, the studio sets aside one veil to give.",
      },
      {
        "@type": "WebSite", "@id": url + "#website", name: brandName, url,
        inLanguage: ["en", "es"], publisher: { "@id": organizationId },
      },
    ],
  };
}
