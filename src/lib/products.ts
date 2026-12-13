export interface ProductVariant {
  color: string;
  colorHex: string;
  inStock: boolean;
  stock?: number;
}

/**
 * Personality tags describe the *character* of a veil — what shoppers feel
 * about it, not what it physically is. Used by the Vela picker on /shop to
 * match a product to a shopper's answers. Keep the union small and add a
 * tag only after deciding what answer maps to it.
 */
export type PersonalityTag =
  | "classic"
  | "floral"
  | "minimal"
  | "special"
  | "limited"
  | "pure"
  | "warm"
  | "soft"
  | "bold";

export interface Product {
  featured?: boolean;
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  price: number;
  collection: string;
  style: string;
  preOrder: boolean;
  variants: ProductVariant[];
  features: string[];
  care: string[];
  /**
   * Character tags. Optional so DB-sourced products that don't yet carry
   * the column stay loadable; the picker falls back to ["classic", "warm"]
   * if missing, so an untagged product still scores positively.
   */
  personality?: PersonalityTag[];
  placeholder: {
    gradient: string;
    accent: string;
  };
}

/** Brand-neutral fallback when a product hasn't been tagged. */
export const DEFAULT_PERSONALITY: PersonalityTag[] = ["classic", "warm"];

/**
 * Build a 3-stop diagonal gradient from a product's variant colors. The
 * `startIndex` cycles which variant leads — used by the product detail page
 * to swap the hero gradient when a different color is selected.
 */
export function variantGradient(
  variants: ProductVariant[],
  startIndex = 0,
): string {
  const palette = ["#FFF8F1", "#F4DDD0", "#F0E6DB"] as const;
  const len = variants.length;
  const stops = [0, 1, 2].map((offset) => {
    const v = len > 0 ? variants[(startIndex + offset) % len] : undefined;
    return v?.colorHex ?? palette[offset];
  });
  return `linear-gradient(135deg, ${stops[0]} 0%, ${stops[1]} 55%, ${stops[2]} 100%)`;
}

export const PRODUCTS: Product[] = [
  {
    id: "grace-veil",
    slug: "grace-veil",
    name: "Grace Veil",
    tagline: "Small scallops in Bali lace",
    description:
      "The scalloped edge of Grace frames the face. Light filters through the flowers of this chalina as it falls over the shoulders.",
    price: 49,
    collection: "Signature",
    style: "Classic Lace",
    preOrder: true,
    variants: [
      { color: "Ivory", colorHex: "#FFFAF0", inStock: true },
      { color: "Pearl White", colorHex: "#F5F0EB", inStock: true },
      { color: "Champagne", colorHex: "#F0E6DB", inStock: true },
    ],
    features: [
      "Hand-finished Bali lace",
      "Scalloped edge detail",
      "Lightweight & breathable",
      "One size · Shoulder length",
    ],
    care: [
      "Hand wash cold with gentle soap",
      "Lay flat to dry on a clean towel",
      "Store folded in the included silk pouch",
      "Steam lightly if needed — do not iron directly",
    ],
    personality: ["classic", "warm", "soft"],
    placeholder: {
      gradient: "from-amber-50 via-orange-50 to-yellow-50",
      accent: "bg-amber-100",
    },
  },
  {
    id: "rosa-veil",
    slug: "rosa-veil",
    name: "Rosa Veil",
    tagline: "Petal upon petal",
    description:
      "The roses on this chalina overlap where the blush lace gathers near the ears. At the shoulders, the folds open and each petal comes into view.",
    price: 52,
    collection: "Signature",
    style: "Floral Lace",
    preOrder: true,
    variants: [
      { color: "Blush", colorHex: "#F5E1E6", inStock: true },
      { color: "Dusty Rose", colorHex: "#D4A0A8", inStock: true },
      { color: "Soft Pink", colorHex: "#F0D0D8", inStock: true },
    ],
    features: [
      "Rose-petal lace motif",
      "Soft blush tones",
      "Soft folds at the temples",
      "One size · Shoulder length",
    ],
    care: [
      "Hand wash cold with gentle soap",
      "Lay flat to dry on a clean towel",
      "Store folded in the included silk pouch",
      "Steam lightly if needed — do not iron directly",
    ],
    personality: ["floral", "warm", "soft"],
    placeholder: {
      gradient: "from-pink-50 via-rose-50 to-pink-100",
      accent: "bg-pink-100",
    },
  },
  {
    id: "serena-veil",
    slug: "serena-veil",
    name: "Serena Veil",
    tagline: "A border of leaves",
    description:
      "A trail of ivory leaves runs along the edge of the Serena chalina. The fuller border rests on the shoulders and curves across the upper back.",
    price: 56,
    collection: "Signature",
    style: "Classic Lace",
    preOrder: true,
    variants: [
      { color: "Cream", colorHex: "#FDF5EE", inStock: true },
      { color: "Ivory", colorHex: "#FFFAF0", inStock: true },
    ],
    features: [
      "Curved leaf motif",
      "Intricate lace border detail",
      "Premium weight fabric",
      "One size · Shoulder length",
    ],
    care: [
      "Hand wash cold with gentle soap",
      "Lay flat to dry on a clean towel",
      "Store folded in the included silk pouch",
      "Steam lightly if needed — do not iron directly",
    ],
    personality: ["classic", "minimal", "soft"],
    placeholder: {
      gradient: "from-stone-50 via-amber-50 to-stone-100",
      accent: "bg-stone-100",
    },
  },
  {
    id: "luz-veil",
    slug: "luz-veil",
    name: "Luz Veil",
    tagline: "A line of white",
    description:
      "Luz is a chalina of sheer white Bali lace. A fine line of embroidery follows the edge from the temples to the collarbone.",
    price: 49,
    collection: "Essentials",
    style: "Minimal",
    preOrder: true,
    variants: [
      { color: "White", colorHex: "#FFFFFF", inStock: true },
      { color: "Snow", colorHex: "#FAFAFA", inStock: true },
    ],
    features: [
      "Clean modern edge finish",
      "Pure Bali lace",
      "Ultra-lightweight",
      "One size · Shoulder length",
    ],
    care: [
      "Hand wash cold with gentle soap",
      "Lay flat to dry on a clean towel",
      "Store folded in the included silk pouch",
      "Steam lightly if needed — do not iron directly",
    ],
    personality: ["minimal", "pure"],
    placeholder: {
      gradient: "from-gray-50 via-white to-gray-50",
      accent: "bg-gray-100",
    },
  },
  {
    id: "esperanza-veil",
    slug: "esperanza-veil",
    name: "Esperanza Veil",
    tagline: "A glimmer of gold",
    description:
      "Gold-toned thread runs among the flowers on this warm ivory chalina. As the folds shift on your shoulders, a different petal catches the light.",
    price: 58,
    collection: "Limited",
    style: "Embellished",
    preOrder: true,
    variants: [
      { color: "Gold Ivory", colorHex: "#F5ECD7", inStock: true },
      { color: "Warm Gold", colorHex: "#E8D5A8", inStock: true },
    ],
    features: [
      "Gold-kissed lace threading",
      "Warm ivory base",
      "Special occasion weight",
      "One size · Shoulder length",
    ],
    care: [
      "Hand wash cold with gentle soap",
      "Lay flat to dry on a clean towel",
      "Store folded in the included silk pouch",
      "Do not wring — handle with care",
    ],
    personality: ["special", "limited", "warm"],
    placeholder: {
      gradient: "from-yellow-50 via-amber-50 to-orange-50",
      accent: "bg-yellow-100",
    },
  },
  {
    id: "hermosa-veil",
    slug: "hermosa-veil",
    name: "Hermosa Veil",
    tagline: "A garden in miniature",
    description:
      "Large flowers cover the crown of the Hermosa chalina. A fine rolled edge follows the petals down to the shoulders.",
    price: 54,
    collection: "Signature",
    style: "Floral Lace",
    preOrder: true,
    variants: [
      { color: "Ivory Floral", colorHex: "#FFF8F0", inStock: true },
      { color: "Blush Floral", colorHex: "#F8E4E8", inStock: true },
      { color: "Cream Floral", colorHex: "#F5EDE4", inStock: true },
    ],
    features: [
      "Large embroidered blooms",
      "All-over floral lace pattern",
      "Soft rolled edges",
      "One size · Shoulder length",
    ],
    care: [
      "Hand wash cold with gentle soap",
      "Lay flat to dry on a clean towel",
      "Store folded in the included silk pouch",
      "Steam lightly if needed — do not iron directly",
    ],
    personality: ["floral", "classic", "warm", "soft"],
    placeholder: {
      gradient: "from-rose-50 via-pink-50 to-amber-50",
      accent: "bg-rose-100",
    },
  },
];

// Catalog reads go through @/lib/lace/queries.ts (listProducts /
// getProductBySlug) — the PRODUCTS const above is kept as the demo
// fallback used when SUPABASE_SERVICE_ROLE_KEY isn't set, with the latest
// shoulder-length chalina artwork and copy. A connected store owns its catalog copy.
