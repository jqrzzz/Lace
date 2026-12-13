import { TRAVELER_PRICE } from "../collections";
import { hundredths, projectSale, readCosts } from "./unit-costs";

export const collections = ["essentials", "signature", "limited", "traveler"] as const;
export type Collection = (typeof collections)[number];

// Each row models one colorway. Buying short packs as if they formed one
// continuous bolt would silently lose a full cut at some pattern lengths.
export const fabrics = {
  yard: { unit: "yd", name: "Continuous lace by the yard", price: "3.99" },
  pack: { unit: "3 m pack", name: "Separate 3 m lace packs", price: "14.99" },
};

export const pendantFinishes = {
  silver: "Silver tone", rose: "Rose gold tone", gold: "Gold tone", copper: "Copper tone",
};
export type PendantFinish = keyof typeof pendantFinishes;
export const pendantPairings: Record<PendantFinish, string> = {
  silver: "White, snow or lavender", rose: "Blush, pink or dusty rose",
  gold: "Ivory, cream or warm gold", copper: "Olive",
};

// Keep the original tab / lot / tabs fields in production snapshots.
// Only newer runs carry a pendant finish. Historical trim stays unassigned.
export const labels = {
  units: "Veils for sale", price: "Trial retail",
  width: "Usable roll width", across: "Cut across roll", length: "Cut along roll",
  loss: "Length lost", lace: "Lace price", minimum: "Minimum order",
  tab: "Price per pendant lot", lot: "Pendants per lot", tooling: "Pendant tooling per run",
  setup: "Motif setup per run", motif: "Embroidery per veil",
  inbound: "Freight + duty per run", minutes: "Finishing per veil", wage: "Loaded hourly rate",
  pack: "Pouch + mailer", postage: "US postage", gift: "One gift delivered",
  fee: "Card rate", fixed: "Fixed fee", goal: "Margin goal",
};
export type Field = keyof typeof labels;
export type Trial = Record<Field, string> & { fabric: keyof typeof fabrics; pendant?: PendantFinish };
export const fields = Object.keys(labels) as Field[];

const whole: Partial<Record<Field, [number, number]>> = {
  units: [1, 9999], width: [1, 240], across: [1, 240], length: [1, 240],
  minimum: [1, 9999], lot: [1, 99999], minutes: [0, 1440],
};

export function unit(name: Field, fabric: Trial["fabric"]) {
  if (name === "minimum") return fabrics[fabric].unit;
  if (name === "minutes") return "min";
  if (["width", "across", "length"].includes(name)) return "in";
  if (["loss", "fee", "goal"].includes(name)) return "%";
  return whole[name] ? "" : "$";
}

export function fieldValue(name: Field, raw: string) {
  if (typeof raw !== "string" || raw.length > 9) return null;
  const bounds = whole[name];
  if (bounds) {
    const value = Number(raw);
    return /^\d+$/.test(raw) && value >= bounds[0] && value <= bounds[1] ? value : null;
  }
  const value = hundredths(raw);
  if (value === null || (name === "price" && value === 0) || (name === "loss" && value > 8000)) return null;
  return value;
}

// Illustrative budgets, not supplier quotes. A 20 × 30 inch test cut
// includes the finishing allowance. Each proposed trim lot costs $125
// for 50 pieces for planning only, regardless of the selected finish.
const base: Trial = {
  units: "50", price: "49", width: "58", across: "20", length: "30", loss: "8",
  fabric: "yard", lace: fabrics.yard.price, minimum: "1", pendant: "silver", tab: "125", lot: "50", tooling: "0",
  setup: "0", motif: "0", inbound: "65", minutes: "18", wage: "16", pack: "1.75",
  postage: "8.40", gift: "12", fee: "2.9", fixed: "0.30", goal: "30",
};
const floral: Trial = {
  ...base, fabric: "pack", lace: fabrics.pack.price, price: "54",
  pendant: "rose", minutes: "24",
};
export const examples: Record<Collection, Trial> = {
  essentials: base,
  signature: floral,
  limited: { ...floral, pendant: "gold", units: "25", price: "58", minutes: "30", lace: "21" },
  traveler: { ...floral, pendant: "gold", price: String(TRAVELER_PRICE), setup: "50", motif: "6", minutes: "30", pack: "2.25" },
};

function cutsPerPack(length: number, loss: number) {
  // 30,000 hundredths of a centimeter in 3 m, 254 in one inch.
  return Math.floor(30000 * (10000 - loss) / (254 * length * 10000));
}

function validate(trial: Trial): { v: Record<Field, number> } | { key: Field; message: string } {
  const v = {} as Record<Field, number>;
  for (const key of fields) {
    const value = fieldValue(key, trial[key]);
    if (value !== null) {
      v[key] = value;
      continue;
    }
    const bounds = whole[key];
    const range = bounds ? "a whole number from " + bounds[0] + " to " + bounds[1] :
      key === "loss" ? "a percentage from 0 to 80" :
      key === "price" ? "a positive price up to $999,999.99" : "a nonnegative number with up to two decimals";
    return { key, message: labels[key] + " needs " + range + "." };
  }
  if (v.across > v.width) {
    return { key: "across", message: "The cut must fit across the usable width." };
  }
  if (trial.fabric === "pack" && !cutsPerPack(v.length, v.loss)) {
    return { key: "length", message: "This cut exceeds a 3 m pack after loss. Try a shorter cut or continuous lace." };
  }
  if (v.fee + v.goal >= 10000) {
    return { key: "goal", message: "Keep the card rate and margin goal together below 100%." };
  }
  return { v };
}

export function trialIssue(trial: Trial) {
  const result = validate(trial);
  return "key" in result ? result : null;
}

export function projectRun(collection: Collection, trial: Trial) {
  if (!trial || !Object.hasOwn(examples, collection) || !Object.hasOwn(fabrics, trial.fabric)) return null;
  if (trial.pendant !== undefined && (typeof trial.pendant !== "string" || !Object.hasOwn(pendantFinishes, trial.pendant))) return null;
  const result = validate(trial);
  if ("key" in result) return null;
  const { v } = result;
  if (collection !== "traveler" && (v.setup || v.motif)) return null;
  const perRow = Math.floor(v.width / v.across);
  const rows = Math.ceil(v.units / perRow);
  const keep = 10000 - v.loss;
  const rowsPerPack = cutsPerPack(v.length, v.loss);
  const needed = trial.fabric === "pack"
    ? Math.ceil(rows / rowsPerPack)
    : Math.ceil(rows * v.length * 10000 / (36 * keep));
  const laceCount = Math.max(needed, v.minimum);
  const lots = Math.ceil(v.units / v.lot);
  const tabCount = lots * v.lot;
  const fabric = laceCount * v.lace;
  const tabs = lots * v.tab;
  const stitching = v.setup + v.motif * v.units;
  // Charge this batch for the entire supplier minimum, with no assumed
  // salvage value on leftovers. Round once per cost bucket for Margins.
  const landed = fabric + tabs + v.tooling + stitching + v.inbound;
  const labor = Math.round(v.wage * v.minutes * v.units / 60);
  const costs = readCosts({
    supply_cents: Math.round(landed / v.units), labor_cents: Math.round(labor / v.units),
    packaging_cents: v.pack, postage_cents: v.postage, gift_cents: v.gift,
    fee_bps: v.fee, fixed_fee_cents: v.fixed, target_bps: v.goal,
  });
  if (!costs) return null;
  const sale = projectSale(v.price, costs);
  // Use exact batch totals here. Per-color cost cards round to the nearest cent,
  // which can otherwise move the recovery point by a full order.
  const upfront = landed + labor + v.units * v.pack;
  const perSale = sale.received - sale.fee - v.postage - v.gift;
  const sellout = v.units * perSale - upfront;
  const recoverAt = sellout < 0 ? null : upfront === 0 ? 0 : Math.ceil(upfront / perSale);
  return {
    v, perRow, rows, rowsPerPack, needed, laceCount, tabCount, fabric, tabs, stitching, landed, labor, costs,
    sale, upfront, perSale, sellout, recoverAt,
  };
}

export type Run = NonNullable<ReturnType<typeof projectRun>>;

// Session data is untrusted. Reject malformed values and discard arbitrary
// extra properties before a quote can be reused in the Margins form.
export function parseDraft(collection: Collection, raw: string | null): Trial | null {
  if (!raw || raw.length > 2048) return null;
  try {
    const data = JSON.parse(raw);
    if (data?.fabric !== "yard" && data?.fabric !== "pack") return null;
    // An older browser draft priced a different trim. Never reuse its rates
    // as an engraved pendant quote.
    if (data.pendant === undefined) return null;
    const trial = { fabric: data.fabric, pendant: data.pendant } as Trial;
    for (const key of fields) trial[key] = data[key];
    return projectRun(collection, trial) ? trial : null;
  } catch {
    return null;
  }
}
