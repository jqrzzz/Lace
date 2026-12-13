import type { Locale } from "./i18n";
import { colorName } from "./catalog-i18n";

interface Study {
  files: Record<string, string>;
  description: Record<Locale, string>;
  detail: Record<Locale, string>;
}

// File names are curated here. New inventory can use the generic style
// portrait without implying we have a sample for its exact shade.
const studies = new Map<string, Study>([
  ["grace-veil", {
    files: { Ivory: "grace-veil", "Pearl White": "grace-pearl-white", Champagne: "grace-champagne" },
    description: { en: "A shoulder-length chalina with scallops framing the face", es: "Chalina a los hombros con festones que enmarcan el rostro" },
    detail: { en: "Tiny petals along a scalloped edge", es: "Pétalos diminutos en un borde festoneado" },
  }],
  ["rosa-veil", {
    files: { Blush: "rosa-veil", "Dusty Rose": "rosa-dusty-rose", "Soft Pink": "rosa-soft-pink" },
    description: { en: "Embroidered roses on a sheer chalina draped over the shoulders", es: "Rosas bordadas en una chalina translúcida que cae sobre los hombros" },
    detail: { en: "Layers of raised petals on fine mesh", es: "Pétalos en relieve sobre tul fino" },
  }],
  ["serena-veil", {
    files: { Cream: "serena-veil", Ivory: "serena-ivory" },
    description: { en: "A lace chalina with a border of leaves resting on the shoulders", es: "Chalina con una orilla de hojas de encaje sobre los hombros" },
    detail: { en: "Leaves curling along the lace border", es: "Hojas que se curvan a lo largo del encaje" },
  }],
  ["luz-veil", {
    files: { White: "luz-veil", Snow: "luz-snow" },
    description: { en: "Fine embroidery along the edge of a shoulder-length white chalina", es: "Bordado fino en la orilla de una chalina blanca a los hombros" },
    detail: { en: "A single embroidered vine on tulle", es: "Una sola guía bordada sobre tul" },
  }],
  ["esperanza-veil", {
    files: { "Gold Ivory": "esperanza-veil", "Warm Gold": "esperanza-warm-gold" },
    description: { en: "Gold-toned thread along the border of a shoulder-length chalina", es: "Hilo dorado en el borde de una chalina a los hombros" },
    detail: { en: "Light catching the gold thread", es: "La luz sobre el hilo dorado" },
  }],
  ["hermosa-veil", {
    files: { "Ivory Floral": "hermosa-veil", "Blush Floral": "hermosa-blush-floral", "Cream Floral": "hermosa-cream-floral" },
    description: { en: "Large embroidered flowers on a chalina falling over the shoulders", es: "Flores grandes bordadas en una chalina que cae sobre los hombros" },
    detail: { en: "Overlapping blooms in ivory lace", es: "Flores entrelazadas en encaje marfil" },
  }],
]);

export function studyFor(slug: string, color?: string) {
  const entry = studies.get(slug);
  if (!entry) return;
  const hasShade = !!color && Object.hasOwn(entry.files, color);
  const filename = hasShade ? entry.files[color] : slug;
  return {
    src: "/images/shop/" + filename + ".webp",
    detail: "/images/shop/" + slug.replace(/-veil$/, "") + "-detail.webp",
    caption: entry.detail,
    alt: (lang: Locale) => (lang === "es" ? "Ilustración. " : "Illustration. ") +
      entry.description[lang] + (hasShade ? " · " + colorName(color, lang) : ""),
  };
}

export function productPortraitPath(slug: string, color?: string) {
  return studyFor(slug, color)?.src;
}
