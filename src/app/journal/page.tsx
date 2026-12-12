import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import { getSortedPosts } from "@/lib/journal";
import { absoluteUrl, breadcrumbs, pageMetadata } from "@/lib/seo";
import { Byline, Cover, MoreStories } from "./Stories";
import styles from "./Journal.module.css";

export const metadata = pageMetadata(
  "/journal",
  "The Journal on Church Veils and Faith",
  "Read essays on veiling for worship, the craft of finishing Bali lace in Guadalajara and the family traditions behind our church veils.",
);

export default function JournalPage() {
  const posts = getSortedPosts();
  const featured = posts.find((post) => post.featured) ?? posts[0];
  const rest = posts.filter((post) => post !== featured);

  const journal = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "The Journal",
    url: absoluteUrl("/journal"),
    numberOfItems: posts.length,
    itemListElement: [featured, ...rest].map((post, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: post.title,
      url: absoluteUrl(`/journal/${post.slug}`),
    })),
  };

  return (
    <div className={`studio-width ${styles.journal}`}>
      <JsonLd data={[journal, breadcrumbs([["Journal", "/journal"]])]} />
      <header className={styles.masthead}>
        <h1>The <em>Journal</em></h1>
        <p>Essays on lace, faith and the family traditions behind our church veils.</p>
      </header>
      <article className={styles.lead}>
        <Cover post={featured} lead />
        <div className={styles.intro}>
          <p className="studio-kicker">{featured.category}</p>
          <h2><Link href={`/journal/${featured.slug}`}>{featured.title}</Link></h2>
          <p className={styles.dek}>{featured.dek}</p>
          <Byline post={featured} />
          <span className={styles.link}>Read the essay</span>
        </div>
      </article>
      <MoreStories posts={rest} />
    </div>
  );
}
