import type { Locale } from "@/lib/i18n";
import { DEFAULT_PERSONALITY, type PersonalityTag, type Product } from "@/lib/products";
import { remainingUnits } from "@/lib/storefront-catalog";

type Label = Record<Locale, string>;

export type GuideOption = {
  label: Label;
  tags: PersonalityTag[];
  colors?: RegExp;
  swatch?: string;
};

export const questions: { prompt: Label; options: GuideOption[] }[] = [
  {
    prompt: { en: "When will you wear your veil?", es: "¿Cuándo usarás tu velo?" },
    options: [
      { label: { en: "Sunday service", es: "Servicio dominical" }, tags: ["classic", "soft"] },
      { label: { en: "Morning prayer", es: "Oración de la mañana" }, tags: ["pure", "minimal", "soft"] },
      { label: { en: "Quinceañera", es: "Quinceañera" }, tags: ["floral", "warm", "soft"] },
      { label: { en: "Wedding", es: "Boda" }, tags: ["classic", "warm", "special"] },
      { label: { en: "Centennial", es: "Centenario" }, tags: ["special", "limited", "warm"] },
    ],
  },
  {
    prompt: { en: "Which lace detail catches your eye?", es: "¿Qué detalle del encaje te gusta más?" },
    options: [
      { label: { en: "Scalloped edge", es: "Borde festoneado" }, tags: ["classic", "soft"] },
      { label: { en: "Floral motifs", es: "Motivos florales" }, tags: ["floral", "warm"] },
      { label: { en: "Clean lines", es: "Líneas sencillas" }, tags: ["minimal", "pure"] },
      { label: { en: "Gold embroidery", es: "Bordado dorado" }, tags: ["special", "warm"] },
    ],
  },
  {
    prompt: { en: "Which shade do you prefer?", es: "¿Qué tono prefieres?" },
    options: [
      { label: { en: "White", es: "Blanco" }, tags: ["pure", "minimal"], colors: /white|snow/i, swatch: "#FFFFFF" },
      { label: { en: "Ivory or cream", es: "Marfil o crema" }, tags: ["classic", "warm"], colors: /ivory|cream/i, swatch: "#FFFAF0" },
      { label: { en: "Blush", es: "Rosa rubor" }, tags: ["floral", "warm"], colors: /blush|rose|pink/i, swatch: "#F5E1E6" },
      { label: { en: "Champagne or gold", es: "Champaña o dorado" }, tags: ["special", "warm"], colors: /champagne|gold/i, swatch: "#E8D5A8" },
      { label: { en: "Any shade", es: "Cualquier tono" }, tags: [] },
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
