import { deliveryCents } from "./delivery";

export const costFields = {
  supply_cents: "Veil or materials",
  labor_cents: "Finishing labor",
  packaging_cents: "Packaging",
  postage_cents: "Outbound postage",
  gift_cents: "Matched gift incl. delivery",
  fixed_fee_cents: "Fixed payment fee",
  fee_bps: "Payment rate",
  target_bps: "Goal margin",
};
export type CostKey = keyof typeof costFields;
export const keys = Object.keys(costFields) as CostKey[];
export type Costs = Record<CostKey, number>;
export interface CostCard { values: Costs; revision: number }

export function readCosts(input: unknown): Costs | null {
  if (input === null || typeof input !== "object" || Array.isArray(input)) return null;
  const result = {} as Costs;
  for (const key of keys) {
    const value = (input as Record<string, unknown>)[key];
    const max = key.endsWith("_bps") ? 9999 : 99999999;
    if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0 || value > max) return null;
    result[key] = value;
  }
  return result.fee_bps + result.target_bps < 10000 ? result : null;
}

/** Convert USD or percentages to cents or basis points, without rounding user input. */
export function hundredths(input: string) {
  if (!/^(?:\d{1,6}(?:\.\d{0,2})?|\.\d{1,2})$/.test(input.trim())) return null;
  const [units, fraction = ""] = input.trim().split(".");
  return Number(units) * 100 + Number(fraction.padEnd(2, "0"));
}

export function projectSale(price: number, c: Costs) {
  const shipping = deliveryCents(price);
  const received = price + shipping;
  const fee = c.fixed_fee_cents + Math.round(received * c.fee_bps / 10000);
  const direct = c.supply_cents + c.labor_cents + c.packaging_cents + c.postage_cents + c.gift_cents;
  const contribution = received - direct - fee;
  // Whole-dollar recommendation with no customer shipping credit. Rounding
  // the variable fee to the nearest cent can move the goal by half a cent.
  const available = 10000 - c.fee_bps - c.target_bps;
  let recommended = Math.max(1, Math.ceil((direct + c.fixed_fee_cents) * 100 / available)) * 100;
  const meetsGoal = (value: number) =>
    (value - direct - c.fixed_fee_cents - Math.round(value * c.fee_bps / 10000)) * 10000 >= value * c.target_bps;
  if (!meetsGoal(recommended)) recommended = Math.ceil(((direct + c.fixed_fee_cents) * 100 + 50) / available) * 100;
  return {
    shipping, received, fee, contribution, margin: contribution / received,
    onTarget: contribution * 10000 >= c.target_bps * received,
    recommended: recommended > 99999999 ? null : recommended,
  };
}
