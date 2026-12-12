import { z } from "zod";
import type { ReportName } from "./catalog";

const count = z.number().int().nonnegative();
const base = { demo: z.boolean(), asOf: z.iso.datetime({ offset: true }) };
const period = z.object({
  from: z.iso.date(), through: z.iso.date(), ordersPlaced: count, salesCents: count,
});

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
      sku: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$/),
      stock: count, threshold: count, sold: count, held: count, inbound: count, target: count, suggested: count,
    })).max(10),
  }),
  sales_snapshot: z.object({
    ...base, currency: z.literal("USD"), current: period, previous: period,
    salesChangeCents: z.number().int(), includesPartialDay: z.boolean(),
  }),
} satisfies Record<ReportName, z.ZodObject>;

export type StudioReport = z.infer<typeof reportSchemas[ReportName]>;
