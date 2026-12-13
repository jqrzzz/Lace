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
  ["Small scallops in Bali lace", "Ondas finas en encaje de Bali"],
  [
    "The scalloped edge of Grace frames the face. Light filters through the flowers of this chalina as it falls over the shoulders.",
    "El borde festoneado de Grace enmarca el rostro. La luz pasa entre las flores de esta chalina de encaje que cae sobre los hombros.",
  ],
  ["Petal upon petal", "Pétalo sobre pétalo"],
  [
    "The roses on this chalina overlap where the blush lace gathers near the ears. At the shoulders, the folds open and each petal comes into view.",
    "Las rosas de esta chalina se juntan donde el encaje se pliega cerca de las orejas. Sobre los hombros, los pliegues se abren y se distingue cada pétalo.",
  ],
  ["A border of leaves", "Una orilla de hojas"],
  [
    "A trail of ivory leaves runs along the edge of the Serena chalina. The fuller border rests on the shoulders and curves across the upper back.",
    "Una guía de hojas color marfil recorre la orilla de la chalina Serena. El borde más tupido descansa sobre los hombros y forma una curva en la espalda.",
  ],
  ["A line of white", "Un trazo en blanco"],
  [
    "Luz is a chalina of sheer white Bali lace. A fine line of embroidery follows the edge from the temples to the collarbone.",
    "Luz es una chalina de encaje de Bali blanco y translúcido. Una línea fina de bordado recorre la orilla desde las sienes hasta la clavícula.",
  ],
  ["A glimmer of gold", "Un reflejo dorado"],
  [
    "Gold-toned thread runs among the flowers on this warm ivory chalina. As the folds shift on your shoulders, a different petal catches the light.",
    "Un hilo dorado recorre las flores de esta chalina color marfil. Al moverse los pliegues sobre los hombros, la luz ilumina un pétalo distinto.",
  ],
  ["A garden in miniature", "Un jardín en miniatura"],
  [
    "Large flowers cover the crown of the Hermosa chalina. A fine rolled edge follows the petals down to the shoulders.",
    "Las flores grandes de la chalina Hermosa cubren la coronilla. Un dobladillo fino y enrollado sigue el contorno de los pétalos hasta los hombros.",
  ],
  ["Hand-finished Bali lace", "Encaje de Bali con acabados a mano"],
  ["One size · Shoulder length", "Talla única · A los hombros"],
  ["Scalloped edge detail", "Borde festoneado"],
  ["Lightweight & breathable", "Ligero y transpirable"],
  ["Rose-petal lace motif", "Encaje con pétalos de rosa"],
  ["Soft blush tones", "Tonos de rosa suave"],
  ["Soft folds at the temples", "Pliegues suaves en las sienes"],
  ["Curved leaf motif", "Hojas en curva"],
  ["Intricate lace border detail", "Borde de encaje con detalles finos"],
  ["Premium weight fabric", "Tela de gran cuerpo"],
  ["Clean modern edge finish", "Borde sencillo y moderno"],
  ["Pure Bali lace", "Encaje puro de Bali"],
  ["Ultra-lightweight", "Ultraligero"],
  ["Gold-kissed lace threading", "Encaje con hilos dorados"],
  ["Warm ivory base", "Base en tono marfil cálido"],
  ["Special occasion weight", "Tela con cuerpo para ocasiones especiales"],
  ["Large embroidered blooms", "Flores grandes bordadas"],
  ["All-over floral lace pattern", "Encaje floral en toda la pieza"],
  ["Soft rolled edges", "Bordes suaves con dobladillo enrollado"],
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
