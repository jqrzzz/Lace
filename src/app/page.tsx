import Link from "next/link";
import Image from "next/image";
import JsonLd from "@/components/JsonLd";
import ProductCard from "@/components/shop/ProductCard";
import { featuredProducts } from "@/lib/storefront-catalog";
import Hero from "@/components/traveler/Hero";
import { ContributeBand, DestinationGrid } from "@/components/traveler/Collection";
import { listProducts } from "@/lib/lace/queries";
import { pageMetadata, siteIdentity } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata("/", "Handcrafted Lace Veils for Church",
  "Shop lace veils finished by hand in Guadalajara and discover the Traveler Collection. For each veil you buy, we set one aside for a sister at another church.");

export default async function HomePage() {
  const featured = featuredProducts(await listProducts());
  return (
    <>
      <JsonLd data={siteIdentity()} />
      <Hero />
      <section className="studio-width studio-section" aria-labelledby="destinations">
        <div className="studio-row">
          <h2 id="destinations">Explore by <em>destination</em></h2>
          <Link className="studio-link" href="/traveler"><span>View all<span className="hidden sm:inline"> destinations</span></span></Link>
        </div>
        <DestinationGrid compact />
        <p className="mt-7 text-xs text-warm-gray">Traveler designs are illustrated previews. Save a favorite to collect its passport stamp.</p>
      </section>
      <ContributeBand />
      {featured.length > 0 && (
        <section className="studio-width studio-section" aria-labelledby="featured">
          <div className="studio-row">
            <h2 id="featured">Featured <em>veils</em></h2>
            <Link className="studio-link" href="/shop">Shop all veils</Link>
          </div>
          <div className="grid gap-7 sm:grid-cols-3">
            {featured.map(product => <ProductCard product={product} key={product.id} />)}
          </div>
          <p className="mt-6 text-xs text-warm-gray">Veil portraits are illustrations. See each style for color options and details.</p>
        </section>
      )}
      <section className="studio-width story-block">
        <Image src="/images/founders.jpeg" width={640} height={500} sizes="(max-width: 720px) 90vw, 42vw" alt="Our founder and her sister at La Luz del Mundo" />
        <div>
          <p className="studio-kicker">Our story</p>
          <h2>A mother’s <em>promise</em></h2>
          <p>Our family started Lace by La Luz so more women could have a veil of their own. We finish each piece of Bali lace in Guadalajara. For every veil you buy, we set one aside for a sister at another church.</p>
          <div className="flex gap-7 flex-wrap">
            <Link className="studio-link" href="/story">Meet our family</Link>
            <Link className="studio-link" href="/mission">How giving works</Link>
          </div>
        </div>
      </section>
      <nav className="service-links studio-width" aria-label="Veil shopping guide">
        <Link href="/shop#veil-guide">Choosing a veil <span>Find your style</span></Link>
        <Link href="/faq#care">Caring for lace <span>Washing and storage</span></Link>
        <Link href="/faq#shipping">US delivery <span>Shipping times and rates</span></Link>
      </nav>
    </>
  );
}
