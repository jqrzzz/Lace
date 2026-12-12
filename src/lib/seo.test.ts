import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as publicGuide } from "@/app/llms.txt/route";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import JsonLd from "@/components/JsonLd";
import { JOURNAL_POSTS } from "./journal";
import { PRODUCTS } from "./products";
import { absoluteUrl, breadcrumbs, pageMetadata, privateMetadata, siteIdentity } from "./seo";
import { EDITIONS } from "./traveler";

const origin = "https://studio.example.test";

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", origin + "/");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", undefined);
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", undefined);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", undefined);
});
afterEach(() => { vi.unstubAllEnvs(); });

describe("Public page identity", () => {
  it("uses one branded title, canonical URL and absolute share image across platforms", () => {
    const description = "Meet the studio.";
    const title = "Our story | Lace by La Luz";
    const url = origin + "/story";
    const images = [{ url: origin + "/images/founders.jpeg", alt: title }];
    const meta = pageMetadata("/story", "Our story", description, "/images/founders.jpeg");
    expect(meta).toMatchObject({
      title: { absolute: title }, description, alternates: { canonical: url },
      openGraph: { title, description, url, siteName: "Lace by La Luz", images },
      twitter: { title, description, card: "summary_large_image", images },
    });
    expect(pageMetadata("/", "Lace by La Luz", description)).toMatchObject({
      title: { absolute: "Lace by La Luz" },
      openGraph: { images: [{ url: origin + "/opengraph-image" }] },
    });
  });

  it("falls back to the store origin for malformed configuration and rejects off-site links", () => {
    for (const value of [undefined, "bad url", "http://localhost:3000", "https://demo.invalid", origin + "/shop"]) {
      vi.stubEnv("NEXT_PUBLIC_SITE_URL", value);
      expect(absoluteUrl("/shop")).toBe("https://lacebylaluz.com/shop");
    }
    expect(() => absoluteUrl("//elsewhere.example.test/shop")).toThrow();
    expect(() => absoluteUrl("https://elsewhere.example.test")).toThrow();
  });

  it("connects the site publisher to a single store identifier", () => {
    const url = origin + "/";
    const storeId = url + "#organization";
    expect(siteIdentity()).toMatchObject({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "OnlineStore", "@id": storeId, url,
          name: "Lace by La Luz", logo: url + "brand/lace-by-la-luz.svg",
        },
        { "@type": "WebSite", "@id": url + "#website", url, publisher: { "@id": storeId } },
      ],
    });
  });

  it("starts breadcrumbs at home and numbers all public URLs in order", () => {
    expect(breadcrumbs([["Traveler", "/traveler"], ["Nairobi", "/traveler/nairobi"]])).toMatchObject({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: origin + "/" },
        { "@type": "ListItem", position: 2, name: "Traveler", item: origin + "/traveler" },
        { "@type": "ListItem", position: 3, name: "Nairobi", item: origin + "/traveler/nairobi" },
      ],
    });
  });

  it("preserves untrusted JSON-LD text without letting it close the script element", () => {
    const data = [{ name: "Lace & light </ScRiPt><p>Outside</p>", description: "<!-- <script>" }];
    const html = renderToStaticMarkup(JsonLd({ data }));
    const script = html.match(/^<script type="application\/ld\+json">([^<]+)<\/script>$/);
    expect(script).not.toBeNull();
    expect(JSON.parse(script![1])).toEqual(data);
  });
});

describe("Crawler discovery", () => {
  it("uses the same restrictions for general crawlers, ChatGPT search and user requests", () => {
    const policy = robots();
    expect(policy.sitemap).toBe(origin + "/sitemap.xml");
    for (const userAgent of ["*", "OAI-SearchBot", "ChatGPT-User"]) {
      expect(policy.rules).toContainEqual({
        userAgent, allow: "/", disallow: ["/admin", "/account", "/api/", "/order/", "/es/account", "/es/order/"],
      });
    }
    expect(privateMetadata("Shopping bag").robots).toMatchObject({ index: false, follow: false });
  });

  it("publishes each public URL once without invented revision dates or private routes", async () => {
    const entries = await sitemap();
    const urls = entries.map(entry => entry.url);
    expect(new Set(urls).size).toBe(urls.length);
    for (const entry of entries) {
      expect(entry.lastModified).toBeUndefined();
      const url = new URL(entry.url);
      expect(url.origin).toBe(origin);
      expect(url.search + url.hash).toBe("");
      expect(url.pathname.replace(/^\/es(?=\/|$)/, "")).not.toMatch(/^\/(admin|account|api|order|cart|login|traveler\/passport)(\/|$)/);
    }
    for (const en of entries.filter(entry => !entry.url.startsWith(origin + "/es"))) {
      const es = origin + "/es" + (en.url.slice(origin.length) === "/" ? "" : en.url.slice(origin.length));
      expect(urls).toContain(es);
      const languages = { en: en.url, es, "x-default": en.url };
      expect(en.alternates?.languages).toEqual(languages);
      expect(entries.find(item => item.url === es)?.alternates?.languages).toEqual(languages);
    }
    const paths = [
      "/", "/craft", "/lookbook", "/gift", "/design", "/impact", "/shop", "/traveler", "/traveler/contribute", "/journal", "/story", "/mission", "/journey",
      "/faq", "/contact", "/centennial", "/privacy", "/terms", "/returns", "/wholesale", "/press", "/founder",
      ...PRODUCTS.map(product => "/product/" + product.slug),
      ...JOURNAL_POSTS.map(post => "/journal/" + post.slug),
      ...EDITIONS.map(edition => edition.href),
    ];
    expect(urls).toEqual(expect.arrayContaining(paths.map(path => origin + path)));
  });

  it("links from the plain-text guide only to published sitemap URLs", async () => {
    const response = publicGuide();
    expect(response.headers.get("content-type")).toMatch(/^text\/plain/);
    const body = await response.text();
    expect(body).toMatch(/^# Lace by La Luz\n/);
    const links = [...body.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)].map(match => match[1]);
    const urls = new Set((await sitemap()).map(entry => entry.url));
    expect(links).toEqual(expect.arrayContaining([origin + "/shop", origin + "/faq", origin + "/journal"]));
    for (const link of links) expect(urls.has(link), link).toBe(true);
  });
});
