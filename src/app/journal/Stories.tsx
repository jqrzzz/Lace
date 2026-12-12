import Image from "next/image";
import Link from "next/link";
import { formatJournalDate, type JournalPost } from "@/lib/journal";
import styles from "./Journal.module.css";

export function Cover({ post, lead = false }: { post: JournalPost; lead?: boolean }) {
  return (
    <div className={styles.cover}>
      <Image
        src={post.cover}
        alt={post.coverAlt}
        fill
        unoptimized
        loading={lead ? "eager" : "lazy"}
        fetchPriority={lead ? "high" : "auto"}
      />
    </div>
  );
}

export function Byline({ post }: { post: JournalPost }) {
  return (
    <p className={styles.byline}>
      <span>By {post.author}, {post.authorRole}</span>
      <time dateTime={post.date}>{formatJournalDate(post.date)}</time>
    </p>
  );
}

export function MoreStories({ posts }: { posts: JournalPost[] }) {
  if (!posts.length) return null;
  return (
    <section className={styles.more} aria-labelledby="more-stories">
      <h2 id="more-stories">More stories</h2>
      <div className={styles.grid}>
        {posts.map((post) => (
          <article key={post.slug} className={styles.story}>
            <Cover post={post} />
            <p className={styles.line}>
              <span className="studio-kicker">{post.category}</span>
              <time dateTime={post.date}>{formatJournalDate(post.date)}</time>
            </p>
            <h3><Link href={`/journal/${post.slug}`}>{post.title}</Link></h3>
            <p>{post.dek}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
