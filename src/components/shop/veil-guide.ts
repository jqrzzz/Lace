import { DEFAULT_PERSONALITY, type PersonalityTag, type Product } from "@/lib/products";
import { remainingUnits } from "@/lib/storefront-catalog";

export type GuideOption = {
  label: string;
  tags: PersonalityTag[];
  colors?: RegExp;
  swatch?: string;
};

export const questions: { prompt: string; options: GuideOption[] }[] = [
  {
    prompt: "When will you wear your veil?",
    options: [
      { label: "Sunday service", tags: ["classic", "soft"] },
      { label: "First communion", tags: ["pure", "minimal", "soft"] },
      { label: "Quinceañera", tags: ["floral", "warm", "soft"] },
      { label: "Wedding", tags: ["classic", "warm", "special"] },
      { label: "Centennial", tags: ["special", "limited", "warm"] },
    ],
  },
  {
    prompt: "Which lace detail catches your eye?",
    options: [
      { label: "Scalloped edge", tags: ["classic", "soft"] },
      { label: "Floral motifs", tags: ["floral", "warm"] },
      { label: "Clean lines", tags: ["minimal", "pure"] },
      { label: "Gold embroidery", tags: ["special", "warm"] },
    ],
  },
  {
    prompt: "Which shade do you prefer?",
    options: [
      { label: "White", tags: ["pure", "minimal"], colors: /white|snow/i, swatch: "#FFFFFF" },
      { label: "Ivory or cream", tags: ["classic", "warm"], colors: /ivory|cream/i, swatch: "#FFFAF0" },
      { label: "Blush", tags: ["floral", "warm"], colors: /blush|rose|pink/i, swatch: "#F5E1E6" },
      { label: "Champagne or gold", tags: ["special", "warm"], colors: /champagne|gold/i, swatch: "#E8D5A8" },
      { label: "Any shade", tags: [] },
    ],
  },
];

// Choose among actual colors on offer. Prefer an available shade in the requested
// palette, then use the occasion and lace preferences to rank matching styles.
export function suggestVeil(products: Product[], answers: GuideOption[]) {
  const palette = answers.at(-1)?.colors;
  const picked = answers.flatMap(answer => answer.tags);
  const ranked = products.flatMap(product => {
    const available = product.variants.filter(v => remainingUnits(v, 0) > 0);
    if (!available.length) return [];
    const shade = available.find(v => palette?.test(v.color));
    const tags = product.personality?.length ? product.personality : DEFAULT_PERSONALITY;
    const score = picked.filter(tag => tags.includes(tag)).length;
    return [{ product, color: (shade ?? available[0]).color, matchesPalette: !palette || !!shade, score }];
  });
  return ranked.sort((a, b) => Number(b.matchesPalette) - Number(a.matchesPalette) || b.score - a.score)[0];
}
