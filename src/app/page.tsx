import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import ProductCard from "@/components/shop/ProductCard";
import { featuredProducts } from "@/lib/storefront-catalog";
import Hero from "@/components/traveler/Hero";
import { ContributeBand, DestinationGrid } from "@/components/traveler/Collection";
import { listProducts } from "@/lib/lace/queries";

export const revalidate = 300;

export default async function HomePage() {
  const featured = featuredProducts(await listProducts());
  return (
    <>
      <Hero />
      <section className="studio-width studio-section">
        <div className="studio-row">
          <h2>Explore by <em>Destination</em></h2>
          <Link className="studio-link" href="/traveler"><span>View all<span className="hidden sm:inline"> destinations</span></span> <ArrowRight /></Link>
        </div>
        <DestinationGrid compact />
        <p className="mt-6 text-xs text-warm-gray">Traveler Collection previews · Concept images of designs in development.</p>
      </section>
      <ContributeBand />
      {featured.length > 0 && (
        <section className="studio-width studio-section">
          <div className="studio-row">
            <h2>Featured <em>Veils</em></h2>
            <Link className="studio-link" href="/shop">Shop all veils <ArrowRight /></Link>
          </div>
          <div className="grid gap-7 sm:grid-cols-3">
            {featured.map(product => <ProductCard product={product} key={product.id} />)}
          </div>
        </section>
      )}
      <section className="studio-width story-block">
        <Image src="/images/founders.jpeg" width={640} height={500} alt="Our founder and her sister at La Luz del Mundo" />
        <div>
          <p className="studio-kicker">Our story</p>
          <h2>A mother’s <em>promise</em></h2>
          <p>Our family started Lace by La Luz so more women could have a veil of their own. We finish each piece of Bali lace in Guadalajara. For every veil you buy, we set one aside for a sister at another church.</p>
          <div className="flex gap-7 flex-wrap">
            <Link className="studio-link" href="/story">Meet our family <ArrowRight /></Link>
            <Link className="studio-link" href="/mission">Our mission <ArrowRight /></Link>
          </div>
        </div>
      </section>
      <div className="impact-row">
        <p>Bali lace <span>✦</span> Finished in Guadalajara</p>
        <Link href="/journey" className="studio-link">Follow the journey <ArrowRight /></Link>
      </div>
    </>
  );
}
