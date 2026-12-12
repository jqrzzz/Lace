import { describe, expect, it } from "vitest";
import { batchRecord, forecast, inspectionTotals, makeSpec, productionAction, updateSample, type Action } from "./production";

const id = "11111111-1111-4111-8111-111111111111";
const spec = {
  ...makeSpec("traveler"), title: "Guadalajara", material: "Ivory lace", artwork: "sun-v2.dst",
  quotes: [
    { supplier: "First", lace: "14.99", minimum: "10", inbound: "65", days: "18", terms: "" },
    { supplier: "Second", lace: "13.20", minimum: "20", inbound: "42", days: "10", terms: "" },
  ], selected: 0,
};
const save = { type: "save", id, spec, revision: 0 } as const;
const sample = updateSample([], save)!;
const approve = { type: "approve", revision: 1, id, design: true, finish: true, wash: true } as const;
const approved = updateSample([sample], approve)!;
const start = { type: "start", id, revision: 2 } as const;
const cutting = updateSample([approved], start)!;
const inspect = {
  type: "inspect", id, revision: 3, inspection: {
    used: 11, tabs: 50, passed: 47, rejected: 3, notes: "Three loose seams", checked: true,
  },
} as const;

describe("Production register", () => {
  it("estimates quotes against whole packs and accounts for every matched gift", () => {
    const first = forecast(spec)!;
    const second = forecast({ ...spec, selected: 1 })!;
    expect(first).toMatchObject({ laceCount: 10, upfront: 120240, sellout: 154960 });
    expect(second.laceCount).toBe(20);
    expect(second.landed - first.landed).toBe(20 * 1320 + 4200 - 10 * 1499 - 6500);
    const largerGift = forecast({ ...spec, trial: { ...spec.trial, gift: "14" } })!;
    expect(largerGift.sellout).toBe(first.sellout - first.v.units * 200);
  });

  it("rejects extra fields, broken quotes, bad trial rates and orphaned selection", () => {
    for (const damaged of [
      { selected: 3 }, { notes: "x".repeat(1201) }, { title: "  " }, { material: null },
      { trial: { ...spec.trial, loss: "90" } }, { trial: { ...spec.trial, price: "NaN" } },
      { quotes: [{ ...spec.quotes[0], lace: "0" }] }, { trial: { ...spec.trial, units: 1 } },
      { quotes: [{ ...spec.quotes[0], days: "1.2" }] }, { stage: "approved" },
    ]) {
      expect(productionAction.safeParse({ ...save, spec: { ...spec, ...damaged } }).success).toBe(false);
    }
    expect(productionAction.safeParse({ ...save, owner: "other" }).success).toBe(false);
    expect(productionAction.safeParse({ ...approve, design: false }).success).toBe(false);
    expect(productionAction.safeParse({ ...approve, wash: undefined }).success).toBe(false);
  });

  it("preserves historic trim rates without inventing a finish or tooling charge", () => {
    const trial = { ...spec.trial, pendant: undefined, tooling: undefined, tab: "92.50", lot: "100", across: "25", length: "50" };
    const original = batchRecord.parse({ ...sample, spec: { ...spec, trial } });
    expect(original.spec.trial.pendant).toBeUndefined();
    expect(forecast(original.spec)).toMatchObject({ laceCount: 13, upfront: 121487, sellout: 153713 });
  });

  it("keeps the pendant finish and tooling rate separate from a selected fabric quote", () => {
    const trial = { ...spec.trial, pendant: "copper", tooling: "27.50" };
    const next = batchRecord.parse({ ...sample, spec: { ...spec, trial } });
    expect(next.spec.trial.pendant).toBe("copper");
    expect(forecast(next.spec)?.landed).toBe(forecast(spec)!.landed + 2750);
    expect(batchRecord.safeParse({ ...sample, spec: { ...spec, trial: { ...trial, pendant: "unknown" } } }).success).toBe(false);
  });

  it("allows drafts without an embroidery file or quote, but blocks approval", () => {
    for (const draft of [{ ...spec, selected: null }, { ...spec, artwork: "" }]) {
      const record = updateSample([], { ...save, spec: draft })!;
      expect(record.stage).toBe("sample");
      expect(updateSample([record], approve)).toBeNull();
    }
  });

  it("prevents duplicate or stale writes, design edits after approval and skipped stages", () => {
    expect(batchRecord.parse(sample).stage).toBe("sample");
    expect(updateSample([sample], save)).toBeNull();
    expect(updateSample([sample], { ...start, revision: 1 })).toBeNull();
    expect(updateSample([approved], approve)).toBeNull();
    expect(updateSample([approved], { ...save, revision: 2 })).toBeNull();
    expect(updateSample([approved], { id, revision: 2, type: "revise" })?.stage).toBe("sample");
    expect(updateSample([approved], { id, revision: 2, type: "cancel" })?.stage).toBe("cancelled");
    expect(updateSample([cutting], { id, revision: 3, type: "cancel" })).toBeNull();
    expect(updateSample([cutting], { id, revision: 3, type: "revise" })).toBeNull();
  });

  it("charges overage at quoted rates and covers gifts only with actual sales", () => {
    const run = forecast(spec)!;
    const totals = inspectionTotals(run, { ...inspect.inspection, tabs: 101 });
    expect(totals.extra).toBe(1499 + 2 * 12500);
    expect(totals.saleableCash).toBe(run.sellout - 3 * run.perSale - totals.extra);
    expect(inspectionTotals(run, { ...inspect.inspection, passed: 0, rejected: 50, used: 1 }))
      .toEqual({ extra: 0, saleableCash: -run.upfront });
  });

  it("checks the final count and pendant use, allowing zero accepted pieces", () => {
    for (const update of [{ passed: 48 }, { used: 0 }, { notes: "" }, { tabs: 12 }, { checked: false }]) {
      const action = { ...inspect, inspection: { ...inspect.inspection, ...update } } as Action;
      expect(updateSample([cutting], action)).toBeNull();
    }
    const rejected = updateSample([cutting], { ...inspect, inspection: { ...inspect.inspection, passed: 0, rejected: 50, tabs: 0 } });
    expect(rejected?.stage).toBe("inspected");
    const closed = updateSample([cutting], inspect)!;
    expect(batchRecord.parse(closed)).toMatchObject({ revision: 4, stage: "inspected", inspection: inspect.inspection });
    expect(batchRecord.safeParse({ ...closed, inspection: null }).success).toBe(false);
    expect(updateSample([closed], { ...inspect, revision: 4 })).toBeNull();
  });
});
