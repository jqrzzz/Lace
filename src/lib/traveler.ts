import { GIFTED_COMMUNITIES } from "./gifted";

// Stable edition numbers are printed on the keepsake cards. The collections
// below are studio proposals, deliberately outside the checkout catalog.
const designs = [
  {
    number: "01", slug: "guadalajara", communityId: "mx-gdl",
    motif: "Morning sun", color: "Ivory",
    story: "The first stop is Guadalajara, where our veils are finished. Picture the light spilling across the steps before morning worship. On this veil, that light becomes a tiny sun at the edge of the lace.",
    stitch: "Fine rays alternate with curling ones around a circle of open ivory mesh.",
  },
  {
    number: "02", slug: "manila", communityId: "ph-man",
    motif: "Sampaguita", color: "Dusty rose",
    story: "In Manila, strands of white sampaguita are often sold along the streets. For the sisters here, we picked a single jasmine blossom, small enough to sit between two scallops.",
    stitch: "Five petals in white thread meet at a gold center. Two leaves follow the curve of the hem.",
  },
  {
    number: "03", slug: "nairobi", communityId: "ke-nai",
    motif: "Acacia", color: "Olive",
    story: "The wide crown of an acacia is a familiar sight on the plains outside Nairobi. Its spreading branches reminded us of the way sisters make room for one more person beside them.",
    stitch: "A narrow trunk divides into fine branches, with tiny knots of gold across the canopy.",
  },
  {
    number: "04", slug: "bogota", communityId: "co-bog",
    motif: "Andean peaks", color: "Periwinkle",
    story: "The mountains east of Bogotá help people find their way through the city. We traced a little stretch of that skyline for anyone who knows the way to church by heart.",
    stitch: "Three peaks overlap in a fine gold outline. Short, sloping stitches catch the light along each ridge.",
  },
] as const;

export const EDITIONS = designs.map((design) => {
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
export type Edition = (typeof EDITIONS)[number];

export function readPassport(value: string | null): Edition[] {
  if (!value) return [];
  try {
    const saved: unknown = JSON.parse(value);
    return Array.isArray(saved) ? EDITIONS.filter((e) => saved.includes(e.slug)) : [];
  } catch {
    return [];
  }
}
