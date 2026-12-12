import { existsSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { JOURNAL_POSTS } from "@/lib/journal";
import { absoluteUrl } from "@/lib/seo";
import JournalPage, { metadata } from "./page";
import JournalPostPage, { generateMetadata, generateStaticParams } from "./[slug]/page";

function structuredData(html: string) {
  const json = html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)?.[1];
  return JSON.parse(json!);
}

describe("Journal discovery", () => {
  it("lists every journal URL once in the same order as the visible links", () => {
    const html = renderToStaticMarkup(JournalPage());
    const [list, trail] = structuredData(html);
    const links = [...html.matchAll(/href="(\/journal\/[^"]+)"/g)].map(([, href]) => href);
    expect(links.toSorted()).toEqual(generateStaticParams().map(({ slug }) => `/journal/${slug}`).sort());
    expect(list).toMatchObject({
      "@type": "ItemList",
      url: metadata.alternates?.canonical,
      numberOfItems: links.length,
      itemListElement: links.map((path, index) => ({ position: index + 1, url: absoluteUrl(path) })),
    });
    expect(trail.itemListElement.at(-1).item).toBe(list.url);
  });

  it.each(JOURNAL_POSTS)("matches the byline, image and canonical URL for $slug", async (post) => {
    const params = Promise.resolve({ slug: post.slug });
    const url = absoluteUrl(`/journal/${post.slug}`);
    const meta = await generateMetadata({ params });
    expect(meta.alternates?.canonical).toBe(url);
    expect(meta.openGraph).toMatchObject({
      type: "article", url, publishedTime: post.date, images: [{ url: url + "/opengraph-image" }],
    });

    const html = renderToStaticMarkup(await JournalPostPage({ params }));
    const [article, trail] = structuredData(html);
    expect(article).toMatchObject({
      "@type": "Article", url, mainEntityOfPage: url, headline: post.title,
      datePublished: post.date, author: { name: post.author }, image: absoluteUrl(post.cover),
    });
    expect(trail.itemListElement.at(-1)).toMatchObject({ name: post.title, item: url });
    expect(existsSync("public" + post.cover)).toBe(true);
    expect(html).toContain(`src="${post.cover}"`);
    expect(html).toContain(`By ${post.author}, ${post.authorRole}`);
    expect(html).toContain(`dateTime="${post.date}"`);
    expect(html).toContain(`href="${post.relatedLink.href}"`);
  });
});
