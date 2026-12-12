import type { Locale } from "./i18n";
import { formatPrice } from "./utils";

// A design target only. The checkout and inventory must always use catalog data.
export const TRAVELER_PRICE = 78;

const descriptions = new Map([
  ["Essentials", {
    en: "Light lace with a clean edge. A simple finish keeps the focus on the way the fabric falls.",
    es: "Encaje ligero con un borde sencillo. El acabado deja que luzca la caída de la tela.",
  }],
  ["Signature", {
    en: "Petals, leaves and scalloped borders frame the face. Each short chalina finishes above the shoulders.",
    es: "Pétalos, hojas y ondas enmarcan el rostro. Cada chalina corta termina arriba de los hombros.",
  }],
  ["Limited", {
    en: "Gold-toned thread catches the light along the lace. The extra detailing gives the border its glow.",
    es: "El hilo de tono dorado capta la luz entre el encaje. Esos detalles le dan brillo al borde.",
  }],
  ["Traveler", {
    en: "Each design pairs a city name with a small embroidered symbol. The price estimate includes preparing and stitching both details.",
    es: "Cada diseño reúne el nombre de una ciudad y un pequeño símbolo bordado. El precio estimado incluye preparar y bordar ambos detalles.",
  }],
]);

export function collectionStory(collection: string, lang: Locale) {
  return descriptions.get(collection)?.[lang] ?? "";
}

export function formatRange(prices: number[], lang: Locale) {
  const valid = prices.filter(price => Number.isFinite(price) && price >= 0);
  if (!valid.length) return "";
  const low = Math.min(...valid), high = Math.max(...valid);
  return formatPrice(low) + (high === low ? "" : "–" + formatPrice(high)) + (lang === "es" ? " USD" : "");
}
