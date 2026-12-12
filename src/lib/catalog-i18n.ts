import type { Locale } from "./i18n";
import type { Product } from "./products";
import { formatPrice } from "./utils";

// Display text only. Cart lines, filters, product links and inventory comparisons
// must continue to use the catalog's own names for products and variants.
export function displayPrice(dollars: number, lang: Locale) {
  return formatPrice(dollars) + (lang === "es" ? " USD" : "");
}

const names = new Map([
  ["Grace Veil", "Velo Grace"],
  ["Rosa Veil", "Velo Rosa"],
  ["Serena Veil", "Velo Serena"],
  ["Luz Veil", "Velo Luz"],
  ["Esperanza Veil", "Velo Esperanza"],
  ["Hermosa Veil", "Velo Hermosa"],
]);

const colors = new Map([
  ["Ivory", "Marfil"],
  ["Pearl White", "Blanco perla"],
  ["Champagne", "Champaña"],
  ["Blush", "Rosa rubor"],
  ["Dusty Rose", "Rosa viejo"],
  ["Soft Pink", "Rosa suave"],
  ["Cream", "Crema"],
  ["White", "Blanco"],
  ["Snow", "Blanco nieve"],
  ["Gold Ivory", "Marfil dorado"],
  ["Warm Gold", "Dorado cálido"],
  ["Ivory Floral", "Marfil floral"],
  ["Blush Floral", "Rosa rubor floral"],
  ["Cream Floral", "Crema floral"],
]);

const styles = new Map([
  ["Classic Lace", "Encaje clásico"],
  ["Floral Lace", "Encaje floral"],
  ["Minimal", "Minimalista"],
  ["Embellished", "Con bordados"],
]);

const collections = new Map([
  ["Signature", "De autor"],
  ["Limited", "Edición limitada"],
  ["Essentials", "Esenciales"],
  ["Centennial", "Centenario"],
  ["Accessories", "Accesorios"],
]);

export const productName = (name: string, lang: Locale) => lang === "es" ? names.get(name) ?? name : name;
export const colorName = (color: string, lang: Locale) => lang === "es" ? colors.get(color) ?? color : color;
export const styleName = (style: string, lang: Locale) => lang === "es" ? styles.get(style) ?? style : style;
export const collectionName = (value: string, lang: Locale) => lang === "es" ? collections.get(value) ?? value : value;

// Translate only recognized catalog copy. A new or edited product keeps the
// merchant's actual details until a matching translation has been written.
const copy = new Map([
  ["Timeless ivory elegance", "La elegancia del marfil"],
  [
    "Our signature piece. The Grace Veil features hand-finished Bali lace with a delicate scalloped edge. Designed for women who carry themselves with quiet confidence and deep reverence. Lightweight, breathable, and beautiful enough to become an heirloom.",
    "El Velo Grace es nuestra pieza de autor. Su encaje de Bali, terminado a mano, lleva un delicado borde festoneado. Es ligero y fresco, una pieza para conservar y pasar de generación en generación.",
  ],
  ["Soft blush with floral whisper", "Pétalos en rosa suave"],
  [
    "The Rosa Veil brings a subtle warmth to your worship. Crafted with blush-toned lace featuring a delicate rose-petal motif woven throughout. For the woman who loves soft femininity with meaning.",
    "El Velo Rosa aporta un toque cálido a tus momentos de oración. El encaje en tonos de rosa lleva un delicado dibujo de pétalos de rosa en toda la pieza.",
  ],
  ["Cathedral-length classic", "Un clásico de largo catedral"],
  [
    "Named for serenity itself. The Serena Veil offers an extended drape inspired by cathedral tradition. Rich lace detailing meets modern comfort — for the woman who wants presence and grace in equal measure.",
    "El Velo Serena toma su nombre de la serenidad. Su caída larga, de estilo catedral, combina la riqueza de un borde de encaje con la comodidad de un corte actual.",
  ],
  ["Pure white radiance", "La luminosidad del blanco puro"],
  [
    "The Luz Veil — named for light itself. Pure white Bali lace with a clean, modern edge. No embellishment, just beautiful simplicity. For the woman who lets her faith speak louder than her accessories.",
    "El Velo Luz hace honor a su nombre con encaje de Bali en blanco puro. Un borde moderno y sin adornos deja que la sencillez del tejido acompañe tu oración.",
  ],
  ["Woven with hope", "Esperanza en cada hilo"],
  [
    "Esperanza means hope — and this veil carries that promise in every thread. A warm ivory base with gold-kissed lace threading that catches light beautifully. For celebrations, special services, and moments that matter.",
    "El Velo Esperanza lleva hilos dorados que atrapan la luz sobre una base de encaje en tono marfil cálido. Una pieza para celebraciones y servicios especiales.",
  ],
  ["Beautiful in every language", "Hermosa en cualquier idioma"],
  [
    "Hermosa — beautiful. This veil combines our finest floral lace with a generous mantilla-style cut. Designed for the woman who wants to feel covered in beauty from head to heart. A bestseller in the making.",
    "El Velo Hermosa combina nuestro fino encaje floral con un corte amplio de mantilla. Su caída envolvente deja ver el dibujo de las flores desde la cabeza hasta los hombros.",
  ],
  ["Hand-finished Bali lace", "Encaje de Bali con acabados a mano"],
  ["Scalloped edge detail", "Borde festoneado"],
  ["Lightweight & breathable", "Ligero y transpirable"],
  ["One size — generous drape", "Talla única con caída amplia"],
  ["Rose-petal lace motif", "Encaje con pétalos de rosa"],
  ["Soft blush tones", "Tonos de rosa suave"],
  ["Gentle drape & coverage", "Caída suave y envolvente"],
  ["One size — generous fit", "Talla única de corte amplio"],
  ["Extended cathedral-length drape", "Caída larga de estilo catedral"],
  ["Intricate lace border detail", "Borde de encaje con detalles finos"],
  ["Premium weight fabric", "Tela de gran cuerpo"],
  ["One size — generous coverage", "Talla única de cobertura amplia"],
  ["Clean modern edge finish", "Borde sencillo y moderno"],
  ["Pure Bali lace", "Encaje puro de Bali"],
  ["Ultra-lightweight", "Ultraligero"],
  ["One size — classic drape", "Talla única con caída clásica"],
  ["Gold-kissed lace threading", "Encaje con hilos dorados"],
  ["Warm ivory base", "Base en tono marfil cálido"],
  ["Special occasion weight", "Tela con cuerpo para ocasiones especiales"],
  ["One size — elegant drape", "Talla única con caída elegante"],
  ["Mantilla-style generous cut", "Corte amplio de mantilla"],
  ["All-over floral lace pattern", "Encaje floral en toda la pieza"],
  ["Soft rolled edges", "Bordes suaves con dobladillo enrollado"],
  ["One size — full coverage drape", "Talla única de cobertura completa"],
  ["Hand wash cold with gentle soap", "Lava a mano con agua fría y jabón suave."],
  ["Lay flat to dry on a clean towel", "Deja secar el velo extendido sobre una toalla limpia."],
  ["Store folded in the included silk pouch", "Guárdalo doblado en la bolsita de seda incluida."],
  ["Steam lightly if needed — do not iron directly", "Si es necesario, aplica un poco de vapor. Evita el contacto directo con la plancha."],
  ["Do not wring — handle with care", "Manipúlalo con cuidado y evita exprimirlo."],
]);

export function productCopy(product: Product, lang: Locale) {
  const translate = (value: string) => lang === "es" ? copy.get(value) ?? value : value;
  return {
    name: productName(product.name, lang),
    style: styleName(product.style, lang),
    collection: collectionName(product.collection, lang),
    tagline: translate(product.tagline),
    description: translate(product.description),
    features: product.features.map(translate),
    care: product.care.map(translate),
  };
}
