import { CARRIERS } from "@/lib/lace/shipping-batch";
import type { ToolDefinition } from "./tools";

const limits: Record<string, number> = {
  order_number: 64, search: 100, tracking_number: 120, carrier: 24,
  reason: 500, reply: 4000, story: 1600, tag: 64,
};

// Validate before formatting an approval or issuing any query. Treat all
// schema properties as closed, including tools from before additionalProperties
// was specified. Never coerce an explicit null/blank refund into a full refund.
export function validToolInput(tool: ToolDefinition, input: unknown): input is Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  const { properties, required } = tool.input_schema;
  if (required?.some(k => !Object.hasOwn(input, k))) return false;
  for (const [key, value] of Object.entries(input)) {
    if (!Object.hasOwn(properties, key)) return false;
    const prop = properties[key];
    if (prop.type === "integer") {
      if (typeof value !== "number" || !Number.isSafeInteger(value)
        || value < (prop.minimum ?? 0) || value > (prop.maximum ?? 2147483647)) return false;
      continue;
    }
    // No other types are needed by any console tool. New schema types
    // require an explicit validator here before dispatch becomes possible.
    if (prop.type !== "string" || typeof value !== "string" || !value.trim()
      || value.length > (limits[key] ?? 128) || (prop.enum && !prop.enum.includes(value))) return false;
    const plain = key === "reply" || key === "story";
    const checked = plain ? value.replace(/[\r\n\t]/g, "") : value;
    if (/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(checked)) return false;
    if (key === "carrier" && !Object.hasOwn(CARRIERS, value)) return false;
    if (key === "order_number" && !/^LL-\d{4}-\d{1,16}$/.test(value)) return false;
    if (key.endsWith("_id") && !/^[a-zA-Z0-9_-]+$/.test(value)) return false;
    // Customer lookup uses a PostgREST disjunction. Restrict searches to
    // literal tokens so model output cannot broaden a query with operators.
    if (key === "search" && !/^[\p{L}\p{M}\p{N} ._+@'’-]+$/u.test(value)) return false;
  }
  return true;
}
