import { z } from "zod";
import type { ReportName } from "./catalog";

const count = z.number().int().nonnegative();
const base = { demo: z.boolean(), asOf: z.iso.datetime({ offset: true }) };
const period = z.object({
  from: z.iso.date(), through: z.iso.date(), ordersPlaced: count, salesCents: count,
});

export const sku = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$/);
export const scenarioInputs = z.strictObject({
  sku: sku.describe("One active SKU, case-insensitive").optional(),
  trialCents: z.number().int().min(1).max(99999999).describe("Optional trial retail price in USD cents").optional(),
});

const projection = z.object({
  retailCents: count, shippingCents: count, contributionCents: z.number().int(),
  marginBps: z.number().int(), meetsGoal: z.boolean(),
});
export const workflowCounts = z.object({
  gifts: z.object({ pending: count, allocated: count, shipped: count, delivered: count }),
  runs: z.object({ sample: count, approved: count, cutting: count, inspected: count, cancelled: count }),
});

export type Workflow = z.infer<typeof workflowCounts>;

// Whitelist nested fields at the external boundary, even if a private query
// gains more columns. SKU is the only business-supplied string we accept.
export const reportSchemas = {
  operations_brief: z.object({
    ...base,
    shipping: z.object({ awaitingShipment: count, oldestChecked: count, needReviewInSample: count }).nullable(),
    stock: z.object({ low: count, outOfStock: count }).nullable(),
    giving: z.object({ pendingGifts: count, pendingVeils: count, assignedGifts: count, assignedVeils: count }).nullable(),
    work: z.object({ newMessages: count, pendingApprovals: count, travelerSubmissions: count }).nullable(),
  }),
  restock_plan: z.object({
    ...base, windowDays: count, leadDays: count, safetyDays: count,
    activeSkus: count, skusToOrder: count, suggestedUnits: count,
    unmatchedHolds: count, truncated: z.boolean(),
    items: z.array(z.object({
      sku,
      stock: count, threshold: count, sold: count, held: count, inbound: count, target: count, suggested: count,
    })).max(10),
  }),
  sales_snapshot: z.object({
    ...base, currency: z.literal("USD"), current: period, previous: period,
    salesChangeCents: z.number().int(), includesPartialDay: z.boolean(),
  }),
  margin_scenarios: z.object({
    ...base, currency: z.literal("USD"), matchedSkus: count, missingCosts: count, priceIssues: count,
    projectedSkus: count, belowGoal: count, truncated: z.boolean(),
    items: z.array(z.object({
      sku, current: projection, trial: projection.nullable(), changeCents: z.number().int().nullable(),
    })).max(10),
  }),
  workflow_snapshot: workflowCounts.extend(base),
} satisfies Record<ReportName, z.ZodObject>;

export type StudioReport = z.infer<typeof reportSchemas[ReportName]>;
