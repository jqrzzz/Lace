export const categories = ["signature", "essentials", "limited", "centennial", "accessories"];

export function parseCents(value: string) {
  const raw = value.trim();
  if (!raw) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return NaN;
  const [whole, cents = ""] = raw.split(".");
  return Number(whole) * 100 + Number(cents.padEnd(2, "0"));
}

export function validCount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 2147483647;
}

export function validSlug(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9](?:[a-z0-9-]{0,98}[a-z0-9])?$/.test(value);
}

export function skuFor(slug: string, color: string) {
  const code = color.normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "");
  return code ? `LL-${slug}-${code}`.toUpperCase() : "";
}
