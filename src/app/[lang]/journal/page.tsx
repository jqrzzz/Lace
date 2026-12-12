import Link from "@/components/StoreLink";
import { getLocale, localize } from "@/lib/i18n";
import JsonLd from "@/components/JsonLd";
import { getSortedPosts } from "@/lib/journal";
import { absoluteUrl, breadcrumbs, pageMetadata } from "@/lib/seo";
import { Byline, Cover, MoreStories } from "./Stories";
import styles from "./Journal.module.css";

interface PageProps {
  params: Promise<{ lang: string }>;
}

export async function generateMetadata({ params }: PageProps) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return pageMetadata(
    "/journal",
    es ? "Diario de encaje, fe y tradición" : "The Journal on Church Veils and Faith",
    es
      ? "Lee las historias de nuestra familia sobre el velo para la oración, el encaje de Bali y los acabados que hacemos a mano en Guadalajara."
      : "Read essays on veiling for worship, the craft of finishing Bali lace in Guadalajara and the family traditions behind our church veils.",
    undefined,
    lang,
  );
}

export default async function JournalPage({ params }: PageProps) {
  const lang = await getLocale(params);
  const es = lang === "es";
  const posts = getSortedPosts(lang);
  const featured = posts.find((post) => post.featured) ?? posts[0];
  const rest = posts.filter((post) => post !== featured);

  const journal = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: es ? "El diario" : "The Journal",
    url: absoluteUrl(localize("/journal", lang)),
    numberOfItems: posts.length,
    itemListElement: [featured, ...rest].map((post, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: post.title,
      url: absoluteUrl(localize(`/journal/${post.slug}`, lang)),
    })),
  };

  return (
    <div className={`studio-width ${styles.journal}`}>
      <JsonLd data={[journal, breadcrumbs([[es ? "Diario" : "Journal", "/journal"]], lang)]} />
      <header className={styles.masthead}>
        <span className={styles.edition}>Lace by La Luz</span>
        <h1>{es ? "El" : "The"} <em>{es ? "diario" : "Journal"}</em></h1>
        <p>{es
          ? "Historias de encaje, de fe y de las costumbres que se heredan en nuestra familia."
          : "Essays on lace, faith and the family traditions behind our church veils."}</p>
      </header>
      <article className={styles.feature}>
        <Cover post={featured} lead />
        <div className={styles.intro}>
          <p className="studio-kicker">{featured.category}</p>
          <h2><Link href={`/journal/${featured.slug}`}>{featured.title}</Link></h2>
          <p className={styles.dek}>{featured.dek}</p>
          <Byline post={featured} lang={lang} />
          <span className={styles.link}>{es ? "Leer el ensayo" : "Read the essay"}</span>
        </div>
      </article>
      <MoreStories posts={rest} lang={lang} />
    </div>
  );
}
