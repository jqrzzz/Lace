import { z } from "zod";
import { getLaceDb } from "@/lib/db";
import { GIFTED_COMMUNITIES } from "@/lib/gifted";

const publicEntry = z.object({
  city: z.string().trim().min(1).max(80),
  country: z.string().trim().min(1).max(80),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  quantity: z.number().int().positive(),
  deliveredAt: z.iso.datetime({ offset: true }),
  story: z.string().trim().min(1).max(400).nullable(),
});

const report = z.object({
  count: z.number().int().nonnegative(),
  entries: z.array(publicEntry),
});

export type ImpactEntry = z.infer<typeof publicEntry>;
export type Impact = { demo: boolean; entries: ImpactEntry[] };

const examples = new Map<string, [number, number]>([
  ["mx-gdl", [20.67, -103.35]], ["sv-ss", [13.7, -89.2]], ["co-bog", [4.7, -74.1]],
  ["pe-lim", [-12.05, -77.04]], ["ke-nai", [-1.29, 36.82]], ["ng-lag", [6.46, 3.4]],
  ["za-joh", [-26.2, 28.05]], ["ph-man", [14.6, 120.98]], ["in-che", [13.08, 80.27]],
]);

export function sampleCenter(id: string) {
  const point = examples.get(id);
  return point ? { latitude: point[0], longitude: point[1] } : undefined;
}

// Always read the current publication decision. Only the local fixture path
// uses sample quantities. The live projection never touches recipient rollups.
export async function getImpact(): Promise<Impact> {
  const db = getLaceDb();
  if (!db) {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error("The delivery report is not configured.");
    }
    const entries = GIFTED_COMMUNITIES.flatMap(({ id, city, country, date, veilsGifted }) => {
      const center = examples.get(id);
      if (!center) return [];
      return [{ city, country, latitude: center[0], longitude: center[1],
        quantity: veilsGifted, deliveredAt: date + "-01T00:00:00Z", story: null }];
    });
    return { demo: true, entries: entries.sort((a, b) => b.deliveredAt.localeCompare(a.deliveredAt)) };
  }
  // One snapshot avoids mixing concurrent releases/withdrawals between pages.
  // The allowlist strips unexpected columns before data reaches a client.
  const { data, error } = await db.rpc("published_mission_impact");
  const parsed = report.safeParse(data);
  if (error || !parsed.success || parsed.data.count !== parsed.data.entries.length) {
    throw new Error("The delivery report is incomplete.");
  }
  return { demo: false, entries: parsed.data.entries };
}
