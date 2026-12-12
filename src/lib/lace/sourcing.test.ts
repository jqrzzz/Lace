import { describe, expect, it } from "vitest";
import { collections, examples, parseDraft, projectRun, type Trial } from "./sourcing";
import { projectSale } from "./unit-costs";
import { TRAVELER_PRICE } from "../collections";

const base = examples.essentials;

describe("Sourcing scenarios", () => {
  it.each(collections)("keeps the %s trial aligned with Margins and one gift per order", group => {
    const trial = examples[group];
    const run = projectRun(group, trial)!;
    expect(run.sale).toEqual(projectSale(run.v.price, run.costs));
    expect(run.costs.gift_cents).toBe(run.v.gift);
    expect(run.sale.contribution).toBe(run.sale.received - run.costs.supply_cents - run.costs.labor_cents
      - run.v.pack - run.v.postage - run.v.gift - run.sale.fee);
    expect(run.sale.recommended).toBeGreaterThan(0);
    expect(parseDraft(group, JSON.stringify({ ...trial, extra: "ignore" }))).toEqual(trial);
  });

  it("prices whole yards, including the cutting allowance and the last partial row", () => {
    const run = projectRun("essentials", { ...base, length: "36", units: "11", loss: "10" });
    expect(run).toMatchObject({ perRow: 2, rows: 6, needed: 7, laceCount: 7, fabric: 7 * 399 });
  });

  it("does not splice remainders across distinct 3 m packs", () => {
    const input = { ...examples.signature, length: "60", loss: "0", units: "9" };
    const run = projectRun("signature", input);
    expect(run).toMatchObject({ rowsPerPack: 1, rows: 5, laceCount: 5, fabric: 5 * 1499 });
    expect(projectRun("signature", { ...input, length: "119" })).toBeNull();
  });

  it("allocates all supplier minimums and whole pendant lots to the current run", () => {
    const run = projectRun("essentials", { ...base, minimum: "100", units: "101" })!;
    expect(run).toMatchObject({ laceCount: 100, tabCount: 150, tabs: 37500, fabric: 39900 });
    expect(run.landed).toBe(39900 + 37500 + 6500);
    expect(run.costs.supply_cents).toBe(Math.round(run.landed / 101));
    expect(run.labor).toBe(101 * 480);
  });

  it("charges engraving tooling once regardless of the number of lots", () => {
    const trial = { ...base, units: "101", tooling: "45.50" };
    const order = projectRun("essentials", trial)!;
    const repeat = projectRun("essentials", { ...trial, tooling: "0" })!;
    expect(order.tabCount).toBe(150);
    expect(order.landed - repeat.landed).toBe(4550);
    expect(repeat.sellout - order.sellout).toBe(4550);
  });

  it("keeps only the selected pendant finish and rejects stale or invalid trim drafts", () => {
    expect(parseDraft("essentials", JSON.stringify({ ...base, pendant: "copper" }))?.pendant).toBe("copper");
    for (const pendant of ["steel", "__proto__", undefined, null, ["gold"]]) {
      expect(parseDraft("essentials", JSON.stringify({ ...base, pendant }))).toBeNull();
    }
  });

  it("charges setup once per city, embroidery per veil and honors the free shipping threshold", () => {
    const traveler = projectRun("traveler", examples.traveler)!;
    expect(traveler.v.price).toBe(TRAVELER_PRICE * 100);
    expect(traveler.stitching).toBe(5000 + 600 * 50);
    expect(traveler.sale.shipping).toBe(0);
    expect(projectRun("essentials", base)?.sale.shipping).toBe(599);
    expect(projectRun("signature", examples.traveler)).toBeNull();
  });

  it.each([
    { price: "0" }, { units: "0" }, { width: "19" }, { across: "25.1" }, { loss: "100" },
    { fee: "30", goal: "70" }, { tab: "1.001" }, { tooling: "-1" }, { minimum: "-1" }, { pack: "" },
    { lot: "0" }, { minutes: "1e2" }, { minutes: "1440", wage: "999999.99" },
  ])("rejects invalid or out-of-range trial %j", patch => {
    const input: Trial = { ...base, ...patch };
    expect(projectRun("essentials", input)).toBeNull();
    expect(parseDraft("essentials", JSON.stringify(input))).toBeNull();
  });

  it("rejects damaged session drafts", () => {
    for (const value of [null, "broken", "null", "{}", JSON.stringify({ ...base, fabric: "__proto__" })]) {
      expect(parseDraft("essentials", value)).toBeNull();
    }
  });
});

describe("cash to cover a batch", () => {
  it("charges actual minimums and packaging once and funds one gift per sale", () => {
    const run = projectRun("traveler", examples.traveler)!;
    expect(run).toMatchObject({ laceCount: 9, perRow: 2, rowsPerPack: 3, tabCount: 50, upfront: 118741 });
    expect(run.perSale).toBe(5504);
    expect(run.recoverAt).toBe(22);
    expect(run.sellout).toBe(156459);
    expect(run.sale.contribution).toBe(3129);
    expect(run.upfront).toBe(run.landed + run.labor + run.v.pack * run.v.units);
  });

  it("distinguishes a batch that cannot pay for itself from one with no upfront spend", () => {
    expect(projectRun("traveler", { ...examples.traveler, price: "5" })?.recoverAt).toBeNull();
    expect(projectRun("essentials", { ...base, wage: "0", lace: "0", tab: "0", inbound: "0", pack: "0" })?.recoverAt).toBe(0);
    expect(projectRun("essentials", { ...base, units: "1", minimum: "500" })?.recoverAt).toBeNull();
  });
});
