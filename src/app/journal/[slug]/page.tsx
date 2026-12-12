import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import JsonLd from "@/components/JsonLd";
import { getPostBySlug, getRelatedPosts, JOURNAL_POSTS } from "@/lib/journal";
import { absoluteUrl, brandName, breadcrumbs, pageMetadata } from "@/lib/seo";
import { Byline, Cover, MoreStories } from "../Stories";
import styles from "../Journal.module.css";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return JOURNAL_POSTS.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();
  const path = `/journal/${slug}`;
  const metadata = pageMetadata(path, post.title, post.excerpt, `${path}/opengraph-image`);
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
  const post = getPostBySlug(slug);
  if (!post) notFound();

  const path = `/journal/${slug}`;
  const url = absoluteUrl(path);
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
    inLanguage: "en-US",
    articleSection: post.category,
    keywords: post.tags,
    author: { "@type": "Person", name: post.author, jobTitle: post.authorRole },
    publisher: { "@type": "Organization", "@id": absoluteUrl("/#organization"), name: brandName },
  };
  const trail = breadcrumbs([["Journal", "/journal"], [post.title, path]]);
  const share = new URLSearchParams({ text: post.title, url });

  return (
    <div className={`studio-width ${styles.journal}`}>
      <JsonLd data={[article, trail]} />
      <article>
        <header className={styles.lead}>
          <div className={styles.intro}>
            <p className={styles.line}>
              <Link href="/journal" className={styles.link}>The Journal</Link>
              <span className="studio-kicker">{post.category}</span>
            </p>
            <h1>{post.title}</h1>
            <p className={styles.dek}>{post.dek}</p>
            <Byline post={post} />
          </div>
          <figure>
            <Cover post={post} lead />
            <figcaption>{post.coverCaption}</figcaption>
          </figure>
        </header>
        <div className={styles.prose}>
          {post.body.map(({ type, text }, index) =>
            type === "heading" ? <h2 key={index}>{text}</h2> : <p key={index}>{text}</p>,
          )}
          <div className={styles.actions}>
            <Link className={styles.link} href={post.relatedLink.href}>{post.relatedLink.label}</Link>
            <a
              href={`https://twitter.com/intent/tweet?${share}`}
              className={styles.link}
              target="_blank"
              rel="noopener noreferrer"
            >
              Share on X
            </a>
          </div>
        </div>
      </article>
      <MoreStories posts={getRelatedPosts(slug)} />
    </div>
  );
}
