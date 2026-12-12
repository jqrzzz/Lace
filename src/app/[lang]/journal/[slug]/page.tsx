import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/components/StoreLink";
import { getLocale, localize } from "@/lib/i18n";
import { notFound } from "next/navigation";
import JsonLd from "@/components/JsonLd";
import { getPostBySlug, getRelatedPosts, JOURNAL_POSTS } from "@/lib/journal";
import { absoluteUrl, brandName, breadcrumbs, pageMetadata } from "@/lib/seo";
import { Byline, Cover, MoreStories } from "../Stories";
import styles from "../Journal.module.css";

interface PageProps {
  params: Promise<{ lang: string; slug: string }>;
}

export function generateStaticParams() {
  return JOURNAL_POSTS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const lang = await getLocale(params);
  const post = getPostBySlug(slug, lang);
  if (!post) notFound();
  const path = `/journal/${slug}`;
  const metadata = pageMetadata(path, post.title, post.excerpt, `${path}/opengraph-image`, lang);
  return {
    ...metadata,
    authors: [{ name: post.author }],
    openGraph: {
      ...metadata.openGraph,
      type: "article",
      publishedTime: post.date,
      section: post.category,
      tags: post.tags,
    },
  };
}

export default async function JournalPostPage({ params }: PageProps) {
  const { slug } = await params;
  const lang = await getLocale(params);
  const post = getPostBySlug(slug, lang);
  if (!post) notFound();

  const path = `/journal/${slug}`;
  const es = lang === "es";
  const url = absoluteUrl(localize(path, lang));
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${url}#article`,
    url,
    mainEntityOfPage: url,
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    image: absoluteUrl(post.cover),
    inLanguage: es ? "es-MX" : "en-US",
    genre: post.genre,
    articleSection: post.category,
    keywords: post.tags,
    author: { "@type": "Person", name: post.author, jobTitle: post.authorRole },
    publisher: { "@type": "Organization", "@id": absoluteUrl("/#organization"), name: brandName },
  };
  const trail = breadcrumbs([[es ? "Diario" : "Journal", "/journal"], [post.title, path]], lang);
  const share = new URLSearchParams({ text: post.title, url });

  return (
    <div className={`studio-width ${styles.journal}`}>
      <JsonLd data={[article, trail]} />
      <article>
        <header className={styles.lead}>
          <div className={styles.intro}>
            <p className={styles.line}>
              <Link href="/journal" className={styles.link}>{es ? "El diario" : "The Journal"}</Link>
              <span className="studio-kicker">{post.category}</span>
            </p>
            <h1>{post.title}</h1>
            <p className={styles.dek}>{post.dek}</p>
            <Byline post={post} lang={lang} />
          </div>
          <figure>
            <Cover post={post} lead />
            <figcaption>{post.coverCaption}</figcaption>
          </figure>
        </header>
        <div className={styles.reading}>
          <nav className={styles.contents} aria-label={es ? "En este artículo" : "In this article"}>
            <p>{es ? "En estas páginas" : "In these pages"}</p>
            <a href="#begin">{es ? "Inicio" : "Opening"}</a>
            {post.body.map((section, index) => section.type === "heading" &&
              <a key={index} href={"#part-" + index}>{section.text}</a>
            )}
            <a href="#more-stories">{es ? "Más historias" : "More stories"}</a>
          </nav>
          <div className={styles.prose} id="begin">
            {post.body.map((section, index) => {
              if (section.type === "illustration") {
                return (
                  <figure key={index} className={styles.spread}>
                    <Image src={post.spread} alt={section.alt} fill unoptimized />
                  </figure>
                );
              }
              return section.type === "heading"
                ? <h2 id={"part-" + index} key={index}>{section.text}</h2>
                : <p key={index}>{section.text}</p>;
            })}
            <div className={styles.actions}>
              <Link className={styles.link} href={post.relatedHref}>{post.relatedLabel}</Link>
              <a
                href={`https://twitter.com/intent/tweet?${share}`}
                className={styles.link}
                target="_blank"
                rel="noopener noreferrer"
              >
                {es ? "Compartir en X" : "Share on X"}
              </a>
            </div>
          </div>
        </div>
      </article>
      <MoreStories posts={getRelatedPosts(slug, lang)} lang={lang} />
    </div>
  );
}
