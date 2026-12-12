import { getLaceDb } from "@/lib/db";
import { reviewSchema, type Review } from "@/lib/lace/mission-review";

// Only invoked after a server-side owner check. Select a single admin page,
// never send delivery references to the public report, staff, or buyers.
export async function loadReviews(ids: string[]) {
  const result = new Map<string, Review>();
  if (!ids.length) return result;
  const db = getLaceDb();
  if (!db) throw new Error("No connection.");
  const { data, error, count } = await db.from("mission_reviews")
    .select("gift_id, revision, proof_reference, verified_at, published_at, city, country, latitude, longitude, public_story", { count: "exact" })
    .in("gift_id", ids);
  if (error || !data || count !== data.length) throw new Error("Incomplete verification history.");
  for (const row of data) {
    const review = reviewSchema.parse(row);
    result.set(review.gift_id, review);
  }
  return result;
}
