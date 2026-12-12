import Link from "@/components/StoreLink";
import Image from "next/image";
import JsonLd from "@/components/JsonLd";
import AtelierStory from "@/components/layout/AtelierStory";
import ProductCard from "@/components/shop/ProductCard";
import { featuredProducts } from "@/lib/storefront-catalog";
import Hero from "@/components/traveler/Hero";
import { ContributeBand, DestinationGrid } from "@/components/traveler/Collection";
import { listProducts } from "@/lib/lace/queries";
import { getLocale, type LocaleParams } from "@/lib/i18n";
import { pageMetadata, siteIdentity } from "@/lib/seo";

export const revalidate = 300;

type Props = { params: LocaleParams };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return pageMetadata("/", es ? "Velos de encaje para la iglesia" : "Handcrafted Lace Veils for Church",
    es ? "Descubre nuestros velos de encaje con acabados a mano en Guadalajara y la Colección Viajera. Por cada velo que compras, apartamos otro para una hermana."
      : "Shop lace veils finished by hand in Guadalajara and discover the Traveler Collection. For each veil you buy, we set one aside for a sister at another church.",
    undefined, lang);
}

// Show a different selection of colors from the full catalog. ProductCard
// falls back to an available shade when a preferred color is sold out.
const featuredColors = new Map([
  ["grace-veil", "Pearl White"], ["rosa-veil", "Dusty Rose"], ["serena-veil", "Ivory"],
  ["luz-veil", "Snow"], ["esperanza-veil", "Warm Gold"], ["hermosa-veil", "Blush Floral"],
]);

export default async function HomePage({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  const featured = featuredProducts(await listProducts());
  return (
    <>
      <JsonLd data={siteIdentity(lang)} />
      <Hero />
      {featured.length > 0 && (
        <section className="studio-width studio-section" aria-labelledby="featured">
          <div className="studio-row">
            <h2 id="featured">{es ? <>Elige tu <em>tono</em></> : <>Find your <em>shade</em></>}</h2>
            <Link className="studio-link" href="/shop">{es ? "Ver todos los velos" : "Shop all veils"}</Link>
          </div>
          <div className="grid gap-7 sm:grid-cols-3">
            {featured.map(product => <ProductCard product={product} color={featuredColors.get(product.slug)} key={product.id} />)}
          </div>
          <p className="mt-6 text-xs text-warm-gray">{es ? "Los retratos son ilustraciones. El tono y el encaje pueden variar." : "Veil portraits are illustrations. Colors and lace details may vary."}</p>
        </section>
      )}
      <AtelierStory />
      <section className="studio-width studio-section" aria-labelledby="destinations">
        <p className="studio-kicker mb-3">{es ? "Colección Viajera" : "The Traveler Collection"}</p>
        <div className="studio-row">
          <h2 id="destinations">{es ? <>Explora por <em>destino</em></> : <>Explore by <em>destination</em></>}</h2>
          <Link className="studio-link" href="/traveler">{es ? "Ver destinos" : "View destinations"}</Link>
        </div>
        <DestinationGrid compact lang={lang} />
        <p className="mt-7 text-xs text-warm-gray">{es ? "Estos diseños son propuestas ilustradas. Guarda tu favorito para obtener un sello en tu pasaporte."
          : "Traveler designs are illustrated previews. Save a favorite to collect its passport stamp."}</p>
      </section>
      <ContributeBand lang={lang} />
      <section className="studio-width story-block pt-14 md:pt-24">
        <figure>
          <Image src="/images/founders.jpeg" width={1093} height={1457} sizes="(max-width: 720px) 90vw, 42vw"
            alt={es ? "Nuestra fundadora y su hermana en La Luz del Mundo" : "Our founder and her sister at La Luz del Mundo"} />
          <figcaption className="text-xs mt-3 text-warm-gray">{es ? "Archivo familiar · Nuestra fundadora y su hermana" : "Family archive · Our founder and her sister"}</figcaption>
        </figure>
        <div>
          <p className="studio-kicker">{es ? "Nuestra historia" : "Our story"}</p>
          <h2>{es ? <>La promesa de <em>una madre</em></> : <>A mother’s <em>promise</em></>}</h2>
          <p>{es ? "Mamá todavía guarda el velo que cosió nuestra abuela, doblado en papel de china. Nuestra familia fundó Lace by La Luz para que más hermanas pudieran tener un velo propio."
            : "Our mother still keeps the veil our grandmother made, folded in tissue paper. Our family started Lace by La Luz so more women could have a veil of their own."}</p>
          <div className="flex gap-7 flex-wrap">
            <Link className="studio-link" href="/story">{es ? "Conoce a la familia" : "Meet our family"}</Link>
            <Link className="studio-link" href="/mission">{es ? "Nuestra misión" : "How giving works"}</Link>
          </div>
        </div>
      </section>
      <nav className="service-links studio-width" aria-label={es ? "Guía para elegir un velo" : "Veil shopping guide"}>
        <Link href="/shop#veil-guide">{es ? "Elige tu velo" : "Choosing a veil"} <span>{es ? "Encuentra tu estilo" : "Find your style"}</span></Link>
        <Link href="/faq#care">{es ? "Cuida el encaje" : "Caring for lace"} <span>{es ? "Lavado y cuidado" : "Washing and storage"}</span></Link>
        <Link href="/faq#shipping">{es ? "Envíos en EE. UU." : "US delivery"} <span>{es ? "Plazos y tarifas" : "Shipping times and rates"}</span></Link>
      </nav>
    </>
  );
}
