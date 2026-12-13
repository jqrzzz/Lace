import { getAdminActorFromCookies } from "@/lib/admin-auth";
import { getLaceDb, isLaceDbConfigured, type LaceServiceClient } from "@/lib/db";
import { batchRecord, makeSpec, type Batch } from "./production";

const message = "Could not load the production register.";

async function allRows<T extends { id: string }>(db: LaceServiceClient, table: string, columns: string) {
  const rows: T[] = [];
  let total: number | null = null;
  do {
    const { count, data, error } = await db.from(table).select(columns, { count: "exact" })
      .order("id").range(rows.length, rows.length + 99);
    if (error || count == null || !data || (total !== null && count !== total) || (count && !data.length)) {
      throw new Error(message);
    }
    total = count;
    rows.push(...data as unknown as T[]);
  } while (rows.length < total);
  if (rows.length !== total || new Set(rows.map(r => r.id)).size !== total) throw new Error(message);
  return rows;
}

export async function readProduction() {
  if (!isLaceDbConfigured()) {
    const suppliers = ["Laurel Lace Studio", "Olive Thread Co."];
    const batches: Batch[] = [{
      id: "5ef6b183-051e-472f-8924-36e0d8543df0", revision: 1, stage: "sample",
      updated_at: "2026-03-04T12:00:00Z", inspection: null,
      spec: {
        ...makeSpec("traveler"), title: "Guadalajara · Morning sun", material: "Shoulder-length ivory chalina, scalloped lace, gold-tone rosette pendant",
        artwork: "GDL-sun-v1.dst", notes: "Compare 20 mm and 28 mm suns inside a scallop. Keep the city name on the card. Weigh the 19 mm engraved pendant and test two flush eyelet stitches on the reinforced hem. Check for pull, snagging and color transfer after washing.",
        quotes: [
          { supplier: suppliers[0], lace: "14.99", minimum: "10", inbound: "65", days: "18", terms: "Sample estimate · 3 m packs" },
          { supplier: suppliers[1], lace: "13.20", minimum: "20", inbound: "42", days: "10", terms: "Sample estimate · check dye lot" },
        ], selected: 0,
      },
    }];
    return { demo: true, suppliers, batches };
  }
  const actor = await getAdminActorFromCookies();
  if (actor?.role !== "owner" || actor.id === "demo") return null;
  const db = getLaceDb();
  if (!db) throw new Error(message);
  const [runs, directory] = await Promise.all([
    allRows<Batch>(db, "production_runs", "id,stage,revision,spec,inspection,updated_at"),
    allRows<{ id: string; name: string }>(db, "suppliers", "id,name"),
  ]);
  return {
    demo: false,
    batches: runs.map(row => batchRecord.parse(row)).sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at)),
    suppliers: directory.map(item => item.name).sort(),
  };
}
