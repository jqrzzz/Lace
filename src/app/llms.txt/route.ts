import { absoluteUrl, brandName } from "@/lib/seo";
import { EDITIONS, localizeEdition } from "@/lib/traveler";

// An optional, human-readable guide to public sources. The same site is
// served to everyone. robots.txt and the sitemap remain independent.
export const dynamic = "force-static";

export function GET() {
  const link = (label: string, path: string) => "- [" + label + "](" + absoluteUrl(path) + ")";
  const text = [
    "# " + brandName, "",
    "> A family studio offering lace veils for church, finished in Guadalajara. For every veil purchased, the studio sets aside one veil to give.",
    "", "## Shop and support", "",
    link("Shop lace veils", "/shop") + " — Follow the individual veil pages for current prices and available colors.",
    link("Size, care and US shipping", "/faq"),
    link("Returns and exchanges", "/returns"),
    link("Contact the studio", "/contact"),
    link("Wholesale", "/wholesale"),
    "", "## Traveler Collection", "",
    "These are independent design previews. They are not for sale. An illustration does not imply a church endorsement.", "",
    link("Collection overview", "/traveler"),
    ...EDITIONS.map(e => link(e.city + " — " + e.motif + " in " + e.color.toLowerCase() + " lace", e.href)),
    link("How to suggest a church or contribute a story", "/traveler/contribute"),
    "", "## About the studio", "",
    link("Our family story", "/story"), link("How giving works", "/mission"),
    link("Journal", "/journal"), link("Press materials", "/press"), "",
    "## En español", "",
    link("Lace by La Luz", "/es") + " — Velos de encaje con acabados a mano en Guadalajara. Por cada velo que compras, apartamos otro para regalar.",
    link("Tienda de velos", "/es/shop"), link("Tallas, cuidados y envíos en EE. UU.", "/es/faq"),
    link("Cambios y devoluciones", "/es/returns"), link("Contacto", "/es/contact"),
    link("Nuestra historia", "/es/story"), link("Nuestra misión", "/es/mission"), link("Diario", "/es/journal"),
    link("Colección Viajera", "/es/traveler") + " — Diseños en desarrollo. Aún no están a la venta.",
    ...EDITIONS.map(e => link(e.city + " — " + localizeEdition(e, "es").motif, "/es" + e.href)),
    link("Sugiere una iglesia o comparte un recuerdo", "/es/traveler/contribute"), "",
  ].join("\n");
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
