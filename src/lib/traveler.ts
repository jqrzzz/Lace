import { GIFTED_COMMUNITIES } from "./gifted";
import type { Locale } from "./i18n";

// Stable edition numbers are printed on the keepsake cards. The collections
// below are studio proposals, deliberately outside the checkout catalog.
const designs = [
  {
    number: "01", slug: "guadalajara", communityId: "mx-gdl", finish: "gold",
    motif: "Morning sun", color: "Ivory",
    story: "The first stop is Guadalajara, where our veils are finished. Picture the light spilling across the steps before morning worship. On this veil, that light becomes a tiny sun at the edge of the lace.",
    stitch: "Fine rays alternate with curling ones around a circle of open ivory mesh.",
  },
  {
    number: "02", slug: "manila", communityId: "ph-man", finish: "rose",
    motif: "Sampaguita", color: "Dusty rose",
    story: "In Manila, strands of white sampaguita are often sold along the streets. For the sisters here, we picked a single jasmine blossom, small enough to sit between two scallops.",
    stitch: "Five petals in white thread meet at a gold center. Two leaves follow the curve of the hem.",
  },
  {
    number: "03", slug: "nairobi", communityId: "ke-nai", finish: "copper",
    motif: "Acacia", color: "Olive",
    story: "The wide crown of an acacia is a familiar sight on the plains outside Nairobi. Its spreading branches reminded us of the way sisters make room for one more person beside them.",
    stitch: "A narrow trunk divides into fine branches, with tiny knots of gold across the canopy.",
  },
  {
    number: "04", slug: "bogota", communityId: "co-bog", finish: "silver",
    motif: "Andean peaks", color: "Periwinkle",
    story: "The mountains east of Bogotá help people find their way through the city. We traced a little stretch of that skyline for anyone who knows the way to church by heart.",
    stitch: "Three peaks overlap in a fine gold outline. Short, sloping stitches catch the light along each ridge.",
  },
] as const;

type Design = (typeof designs)[number];
type EditionCopy = Record<"motif" | "color" | "story" | "stitch", string>;
export type Edition = Pick<Design, "number" | "slug" | "communityId" | "finish"> & EditionCopy & {
  city: string;
  country: string;
  church: string;
  href: string;
  detail: string;
  portrait: string;
};

export const EDITIONS: Edition[] = designs.map((design) => {
  const match = GIFTED_COMMUNITIES.find((entry) => entry.id === design.communityId);
  if (!match) throw new Error(`No community for ${design.slug}`);
  return {
    ...design,
    city: match.city,
    country: match.country,
    church: match.community,
    href: `/traveler/${design.slug}`,
    detail: `/images/traveler/${design.slug}.webp`,
    portrait: `/images/traveler/${design.slug}-portrait.webp`,
  };
});

const spanish: Record<Edition["slug"], EditionCopy & Partial<Pick<Edition, "country" | "church">>> = {
  guadalajara: {
    motif: "Sol de la mañana", color: "Marfil",
    story: "El viaje empieza en Guadalajara, donde damos el último toque a cada velo. Imagina la luz sobre los escalones de la iglesia antes de la oración de la mañana. En el borde del encaje, esa luz toma la forma de un pequeño sol.",
    stitch: "Alrededor de un círculo de tul color marfil se alternan rayos finos, unos rectos y otros curvos.",
  },
  manila: {
    country: "Filipinas", motif: "Sampaguita", color: "Rosa antiguo",
    story: "En las calles de Manila se venden guirnaldas de sampaguitas blancas. Para las hermanas de la ciudad elegimos una sola flor de ese jazmín, tan pequeña que cabe entre dos ondas del encaje.",
    stitch: "Cinco pétalos de hilo blanco se unen en un centro dorado. Dos hojas siguen la curva del dobladillo.",
  },
  nairobi: {
    country: "Kenia", church: "Hermanas de Nairobi", motif: "Acacia", color: "Verde olivo",
    story: "En las llanuras que rodean Nairobi se distingue a lo lejos la copa de las acacias. Sus ramas abiertas nos recuerdan a las hermanas que siempre hacen un lugar más a su lado.",
    stitch: "De un tronco delgado nacen ramas finas. Pequeños nudos de hilo dorado salpican la copa.",
  },
  bogota: {
    motif: "Cumbres andinas", color: "Azul lavanda",
    story: "Los cerros al oriente de Bogotá sirven de guía para recorrer la ciudad. Trazamos un pedacito de ese horizonte pensando en quienes se saben de memoria el camino a la iglesia.",
    stitch: "Un hilo dorado dibuja tres picos que se superponen. Las puntadas cortas e inclinadas reflejan la luz de cada ladera.",
  },
};

// Localization is display-only. Links, saved slugs and the English catalog stay stable.
export function localizeEdition(edition: Edition, lang: Locale): Edition {
  const original = EDITIONS.find(item => item.slug === edition.slug) ?? edition;
  return lang === "es" ? { ...original, ...spanish[original.slug] } : original;
}

export function embroideryAlt(edition: Edition, lang: Locale) {
  const color = edition.color.toLowerCase();
  return lang === "es"
    ? `${edition.motif} en hilo dorado sobre encaje color ${color}`
    : `${edition.motif} in gold thread on ${color} lace`;
}

export function readPassport(value: string | null): Edition[] {
  if (!value) return [];
  try {
    const saved: unknown = JSON.parse(value);
    return Array.isArray(saved) ? EDITIONS.filter((e) => saved.includes(e.slug)) : [];
  } catch {
    return [];
  }
}
