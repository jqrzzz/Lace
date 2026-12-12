import { getLaceDb } from "@/lib/db";
import { readCatalog } from "@/lib/lace/catalog-data";
import { getMissionTotals } from "@/lib/lace/mission-data";
import { readProduction } from "@/lib/lace/production-data";
import { collections, examples, projectRun } from "@/lib/lace/sourcing";
import { readCosts } from "@/lib/lace/unit-costs";
import { z } from "zod";
import type { MarginInput } from "./contribution";
import { sku, workflowCounts } from "./report-schemas";

async function liveInputs(name: "studio_margin_inputs" | "studio_workflow_snapshot") {
  const db = getLaceDb();
  if (!db) throw new Error("Studio records unavailable.");
  const { data, error } = await db.rpc(name);
  if (error || !data) throw new Error("Could not verify the studio snapshot.");
  return data;
}

const variant = z.object({
  sku, retailCents: z.number().int().nonnegative(), conflict: z.boolean(), costs: z.unknown(),
});

// Only the owner console may receive these inputs. Public-facing exports,
// prompts, Actions and MCP must use the explicit contributions projection.
export async function marginInputs(demo: boolean): Promise<MarginInput[]> {
  if (demo) {
    const catalog = await readCatalog();
    if (!catalog.demo) throw new Error("Unexpected catalog source.");
    return catalog.products.flatMap(product => {
      const category = collections.find(key => key === product.category);
      const costs = category ? projectRun(category, examples[category])?.costs ?? null : null;
      return product.product_variants.map(v => ({
        sku: v.sku, retailCents: product.price_cents, conflict: false, costs,
      }));
    });
  }
  const seen = new Set<string>();
  return z.array(variant).parse(await liveInputs("studio_margin_inputs")).map(row => {
    const key = row.sku.toUpperCase();
    const costs = readCosts(row.costs);
    if (seen.has(key) || (!costs && row.costs !== null)) throw new Error("Invalid margin inputs.");
    seen.add(key);
    return { ...row, costs };
  });
}

export async function workflow(demo: boolean) {
  if (!demo) return workflowCounts.parse(await liveInputs("studio_workflow_snapshot"));
  const [records, mission] = await Promise.all([readProduction(), getMissionTotals(null)]);
  if (!records?.demo || !mission.demo || mission.assigned) throw new Error("Unexpected example data.");
  const runs = { sample: 0, approved: 0, cutting: 0, inspected: 0, cancelled: 0 };
  for (const batch of records.batches) runs[batch.stage]++;
  return workflowCounts.parse({
    runs,
    gifts: { pending: mission.pending, allocated: 0, shipped: 0, delivered: mission.delivered },
  });
}
