import { EDITIONS, localizeEdition, type Edition } from "@/lib/traveler";
import type { Locale } from "@/lib/i18n";
import listings from "./places.json";
import photos from "./photos.json";
import { designs } from "./series";

export type Place = (typeof listings)[number] & { edition?: Edition["slug"] };

export { designs };

export const images = new Map(photos.map(p => [p.id, p]));
export const places: Place[] = [...designs, ...listings];
const byId = new Map(places.map(p => [p.id, p]));
const regions = { en: new Intl.DisplayNames("en", { type: "region" }), es: new Intl.DisplayNames("es-MX", { type: "region" }) };
export const countryName = (code: string, lang: Locale) => regions[lang].of(code) || code;
export const countries = [...new Set(listings.map(p => p.code))];
export const photoTour = photos.map(p => byId.get(p.id)!);

type Query = { church?: string | string[]; design?: string | string[] };
export function resolveStudy(query?: Query) {
  const place = typeof query?.church === "string" && byId.get(query.church) || designs[0];
  const motif = EDITIONS.find(e => e.slug === query?.design)
    ?? EDITIONS.find(e => e.slug === place.edition) ?? EDITIONS[0];
  return { place, motif };
}

export function studyQuery(place: Place, motif: Edition) {
  return new URLSearchParams({ church: place.id, design: motif.slug }).toString();
}

export function proposal(query: Query | undefined, lang: Locale) {
  if (typeof query?.church !== "string" || !byId.has(query.church)) return;
  const { place, motif } = resolveStudy(query);
  const study = localizeEdition(motif, lang);
  return {
    church: place.edition ? "" : place.name, city: place.city, country: countryName(place.code, lang),
    motif: lang === "es"
      ? `«${place.city}» junto al motivo «${study.motif}» en encaje de color ${study.color.toLowerCase()}. `
      : `“${place.city}” beside the ${study.motif.toLowerCase()} on ${study.color.toLowerCase()} lace. `,
  };
}

const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\d]+/gu, " ").trim();
const index = listings.map(place => ({
  place, city: fold(place.city),
  // The directory often uses a Spanish display name and a local or English slug.
  terms: fold([place.name, place.city, place.id, place.code, place.region, countryName(place.code, "en"), countryName(place.code, "es")].join(" ")),
}));

export function findChurches(search: string, country = "", withPhoto = false) {
  const text = fold(search);
  const words = text.split(" ");
  return index.filter(({ place, terms }) =>
    (!country || country === place.code) && (!withPhoto || images.has(place.id)) && words.every(w => terms.includes(w))
  ).sort((a, b) => Number(b.city === text) - Number(a.city === text)
    || Number(images.has(b.place.id)) - Number(images.has(a.place.id))
    || a.place.name.localeCompare(b.place.name, "es")).map(row => row.place as Place);
}
