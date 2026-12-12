import type { ImpactEntry } from "@/lib/lace/impact";

export function yearOf(entry: ImpactEntry) {
  return String(new Date(entry.deliveredAt).getUTCFullYear());
}

// A city may receive deliveries in several shipments. Count the veils in
// each shipment once and keep cities with the same name in different countries separate.
export function summarize(entries: ImpactEntry[], year: string) {
  type City = Pick<ImpactEntry, "city" | "country" | "latitude" | "longitude" | "quantity"> &
    { id: string; months: string[]; stories: string[] };
  const cities = new Map<string, City>();
  let total = 0;
  for (const entry of entries) {
    if (year && yearOf(entry) !== year) continue;
    const { city, country, latitude, longitude, quantity, story, deliveredAt } = entry;
    const id = JSON.stringify([city, country]).normalize("NFC").toLowerCase();
    const place: City = cities.get(id) ?? { id, city, country, latitude, longitude, quantity: 0, months: [], stories: [] };
    const month = new Date(deliveredAt).toISOString().slice(0, 7);
    if (!place.months.includes(month)) place.months.push(month);
    if (story && !place.stories.includes(story)) place.stories.push(story);
    place.quantity += quantity;
    cities.set(id, place);
    total += quantity;
  }
  return { total, places: Array.from(cities.values()) };
}
