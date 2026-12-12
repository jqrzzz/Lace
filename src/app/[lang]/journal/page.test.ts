import { existsSync } from "node:fs";
import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/components/LocaleProvider";
import { locales } from "@/lib/i18n";
import { getPostBySlug, JOURNAL_POSTS } from "@/lib/journal";
import { shareImage } from "@/lib/og";
import { absoluteUrl } from "@/lib/seo";
import JournalPage, { generateMetadata as journalMetadata } from "./page";
import JournalPostPage, { generateMetadata, generateStaticParams } from "./[slug]/page";
import SocialImage from "./[slug]/opengraph-image";

vi.mock("@/lib/og", () => ({
  OG_CONTENT_TYPE: "image/png", OG_SIZE: { width: 1200, height: 630 }, shareImage: vi.fn(),
}));

function structuredData(html: string) {
  const json = html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)?.[1];
  return JSON.parse(json!);
}

describe.each(locales)("Journal discovery (%s)", (lang) => {
  const es = lang === "es";
  const prefix = es ? "/es" : "";
  const journal = prefix + "/journal";
  function render(children: ReactNode) {
    const props = { lang, children };
    return renderToStaticMarkup(createElement(LocaleProvider, props));
  }

  it("lists the localized URLs in their visible reading order", async () => {
    const params = Promise.resolve({ lang });
    const meta = await journalMetadata({ params });
    const html = render(await JournalPage({ params }));
    const [list, trail] = structuredData(html);
    const links = [...html.matchAll(/href="((?:\/es)?\/journal\/[^"]+)"/g)].map(([, href]) => href);
    expect(links.toSorted()).toEqual(generateStaticParams().map(({ slug }) => journal + "/" + slug).sort());
    expect(meta.alternates?.canonical).toBe(absoluteUrl(journal));
    expect(list).toMatchObject({
      "@type": "ItemList", name: es ? "El diario" : "The Journal",
      url: meta.alternates?.canonical, numberOfItems: links.length,
      itemListElement: links.map((path, index) => ({ position: index + 1, url: absoluteUrl(path) })),
    });
    expect(trail.itemListElement.at(-1).item).toBe(list.url);
    expect(html).toContain(es ? "14 de marzo de 2026" : "March 14, 2026");
    expect(html).toContain(es ? "El lenguaje del encaje" : "The Language of Lace");
    expect(html).toContain(es ? "Un relato de ficción" : "A short work of fiction");
  });

  it.each(JOURNAL_POSTS)("matches the byline, content, schema and sharing links for $slug", async (original) => {
    const { slug, author, date } = original;
    const post = getPostBySlug(slug, lang)!;
    const params = Promise.resolve({ lang, slug });
    const path = "/journal/" + slug;
    const url = absoluteUrl(prefix + path);
    const meta = await generateMetadata({ params });
    expect(meta.alternates).toMatchObject({
      canonical: url, languages: { en: absoluteUrl(path), es: absoluteUrl("/es" + path) },
    });
    expect(meta.openGraph).toMatchObject({
      type: "article", url, locale: es ? "es_MX" : "en_US", publishedTime: date,
      description: post.excerpt, images: [{ url: url + "/opengraph-image" }],
    });

    const html = render(await JournalPostPage({ params }));
    const [article, trail] = structuredData(html);
    expect(article).toMatchObject({
      "@type": "Article", url, mainEntityOfPage: url, headline: post.title,
      inLanguage: es ? "es-MX" : "en-US", datePublished: date, author: { name: author },
      genre: post.genre, image: absoluteUrl(post.cover), articleSection: post.category,
    });
    expect(trail.itemListElement.at(-1)).toMatchObject({ name: post.title, item: url });
    expect(html).toContain(`<h1>${post.title}</h1>`);
    expect(html).toContain(`${es ? "Por" : "By"} ${author}, ${post.authorRole}`);
    expect(html).toContain(`dateTime="${date}"`);
    expect(html).toContain(`href="${prefix + post.relatedHref}"`);
    expect(html).toContain(`href="${journal}"`);
    expect(html).toContain(`url=${encodeURIComponent(url)}`);
    expect(html).toContain(`alt="${post.coverAlt}"`);
    expect(html).toContain(`src="${post.spread}"`);
    for (const section of post.body) {
      expect(html).toContain(section.type === "illustration" ? section.alt : section.text);
    }
    if (es) {
      expect(html).not.toContain(original.title);
      expect(html).not.toContain('href="/journal/');
    }
    await SocialImage({ params });
    expect(shareImage).toHaveBeenLastCalledWith(expect.objectContaining({
      label: (es ? "Diario · " : "Journal · ") + post.genre,
      title: post.title, caption: (es ? "Por " : "By ") + author, image: post.cover,
    }));
  });
});

it.each(JOURNAL_POSTS)("bundles both illustrations for $slug", ({ cover, spread }) => {
  for (const image of [cover, spread]) expect(existsSync("public" + image), image).toBe(true);
});
