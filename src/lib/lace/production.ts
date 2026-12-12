import { z } from "zod";
import { collections, examples, fields, pendantFinishes, projectRun, type Collection, type Field, type Run, type Trial } from "./sourcing";

export const stages = {
  sample: "Sampling", approved: "Approved", cutting: "In production", inspected: "Inspected", cancelled: "Cancelled",
};
const required = (max: number) => z.string().trim().min(1).max(max);
const amount = z.string().regex(/^\d{1,6}(?:\.\d{1,2})?$/);
const count = z.string().regex(/^[1-9]\d{0,3}$/);
const finishes = Object.keys(pendantFinishes) as (keyof typeof pendantFinishes)[];
const trialSchema = z.strictObject({
  ...Object.fromEntries(fields.map(field => [field, required(9)])) as Record<Field, z.ZodString>,
  fabric: z.enum(["pack", "yard"]),
  // Older production records do not have a separate tooling charge.
  tooling: required(9).default("0"),
  pendant: z.enum(finishes).optional(),
});

const quoteSchema = z.strictObject({
  supplier: required(120), lace: amount.refine(v => Number(v) > 0), minimum: count,
  inbound: amount, days: count, terms: z.string().trim().max(300),
});

export type Quote = z.infer<typeof quoteSchema>;

// A quote is for the same cut, usable width and unit as the sample.
// All other assumptions remain those of the saved sourcing snapshot.
export function pricedTrial(trial: Trial, quote?: Quote): Trial {
  if (!quote) return trial;
  const { minimum, lace, inbound } = quote;
  return { ...trial, minimum, lace, inbound };
}

const specSchema = z.strictObject({
  collection: z.enum(collections), title: required(100), material: required(250),
  artwork: z.string().trim().max(160), notes: z.string().trim().max(1200),
  trial: trialSchema, quotes: z.array(quoteSchema).max(6), selected: z.number().int().min(0).max(5).nullable(),
}).refine(spec => {
  if (spec.selected !== null && !spec.quotes[spec.selected]) return false;
  if (!projectRun(spec.collection, spec.trial)) return false;
  return spec.quotes.every(quote => projectRun(spec.collection, pricedTrial(spec.trial, quote)));
});

export type Spec = z.infer<typeof specSchema>;

export function makeSpec(collection: Collection): Spec {
  return { collection, title: "", material: "", artwork: "", notes: "", trial: { ...examples[collection] }, quotes: [], selected: null };
}

export function forecast(spec: Spec) {
  const quote = spec.selected === null ? undefined : spec.quotes[spec.selected];
  return projectRun(spec.collection, pricedTrial(spec.trial, quote));
}

const inspectionSchema = z.strictObject({
  used: z.number().int().min(1).max(9999999), tabs: z.number().int().min(0).max(99999),
  passed: z.number().int().min(0).max(9999), rejected: z.number().int().min(0).max(9999),
  notes: required(600), checked: z.literal(true),
}).refine(i => i.passed + i.rejected > 0 && i.tabs >= i.passed);

export type Inspection = z.infer<typeof inspectionSchema>;
// Charge whole extra units and trim lots if the agreed buy was exceeded.
// Rejects consume the budget, yet bring in no sales or matched gifts.
export function inspectionTotals(run: Run, i: Inspection) {
  const extraLace = Math.max(0, i.used - run.laceCount) * run.v.lace;
  const extraTabs = Math.max(0, Math.ceil((i.tabs - run.tabCount) / run.v.lot)) * run.v.tab;
  const extra = extraLace + extraTabs;
  return { extra, saleableCash: i.passed * run.perSale - run.upfront - extra };
}

export function canApprove(spec: Spec) {
  return spec.selected !== null && (spec.collection !== "traveler" || !!spec.artwork.trim());
}

const key = { id: z.uuid(), revision: z.number().int().min(1).max(2147483646) };
export const productionAction = z.discriminatedUnion("type", [
  z.strictObject({ ...key, revision: z.number().int().min(0).max(2147483646), type: z.literal("save"), spec: specSchema }),
  z.strictObject({ ...key, type: z.literal("approve"), finish: z.literal(true), wash: z.literal(true), design: z.literal(true) }),
  z.strictObject({ ...key, type: z.literal("inspect"), inspection: inspectionSchema }),
  z.strictObject({ ...key, type: z.enum(["start", "cancel", "revise"]) }),
]);
export type Action = z.infer<typeof productionAction>;

const fits = (spec: Spec, i: Inspection) => i.passed + i.rejected === Number(spec.trial.units);

export const batchRecord = z.object({
  ...key, spec: specSchema, stage: z.enum(["sample", "approved", "cutting", "inspected", "cancelled"]),
  updated_at: z.iso.datetime({ offset: true }), inspection: inspectionSchema.nullable(),
}).refine(row => (row.stage === "sample" || row.stage === "cancelled" || canApprove(row.spec))
  && (row.stage === "inspected" ? !!row.inspection && fits(row.spec, row.inspection) : row.inspection === null));
export type Batch = z.infer<typeof batchRecord>;

// Demo follows the same revision and transition checks as the live RPC.
export function updateSample(batches: Batch[], input: Action, date = new Date()): Batch | null {
  const parsed = productionAction.safeParse(input);
  if (!parsed.success) return null;
  const action = parsed.data;
  const previous = batches.find(row => row.id === action.id);
  if ((previous?.revision ?? 0) !== action.revision) return null;
  const next = { id: action.id, revision: action.revision + 1, updated_at: date.toISOString() };
  if (action.type === "save") {
    if (previous && previous.stage !== "sample") return null;
    return { ...next, spec: action.spec, stage: "sample", inspection: null };
  }
  if (!previous) return null;
  const record = { ...previous, ...next };
  if (action.type === "cancel" && ["sample", "approved"].includes(record.stage)) return { ...record, stage: "cancelled" };
  if (action.type === "approve" && previous.stage === "sample" && canApprove(record.spec)) return { ...record, stage: "approved" };
  if (action.type === "revise" && previous.stage === "approved") return { ...record, stage: "sample" };
  if (action.type === "start" && previous.stage === "approved") return { ...record, stage: "cutting" };
  if (action.type === "inspect" && previous.stage === "cutting" && fits(record.spec, action.inspection)) {
    return { ...record, stage: "inspected", inspection: action.inspection };
  }
  return null;
}
