import { EDITIONS } from "@/lib/traveler";

// The four studio designs have city-centre pins of their own. In particular,
// Manila and Nairobi are concepts, not verified listings in this snapshot.
const centers = {
  guadalajara: ["MX", 20.67, -103.35], manila: ["PH", 14.6, 120.98],
  nairobi: ["KE", -1.29, 36.82], bogota: ["CO", 4.61, -74.08],
} as const;
export const designs = EDITIONS.map(({ slug, city }) => {
  const [code, latitude, longitude] = centers[slug];
  return { id: "series-" + slug, edition: slug, city, name: city, region: "", code, latitude, longitude };
});
