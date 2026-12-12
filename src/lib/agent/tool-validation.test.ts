import { describe, expect, it } from "vitest";
import { getTool } from "./tools";
import { validToolInput } from "./tool-validation";

describe("Closed console tools", () => {
  it.each([
    ["list_orders", { status: "paid", limit: 1, search: "Test O’Hara" }],
    ["list_customers", { search: "b+studio@example.test" }],
    ["get_order", { order_number: "LL-2026-10245" }],
    ["operations_brief", {}],
    ["draft_inbox_reply", { message_id: "test-1", reply: "Hi,\nThank you for reaching out." }],
    ["refund_order", { order_number: "LL-2026-10245", reason: "Paid twice" }],
  ] as const)("allows validated input for %s", (tool, input) => {
    expect(validToolInput(getTool(tool)!, input)).toBe(true);
  });

  it.each([
    ["list_orders", null],
    ["list_orders", []],
    ["list_orders", { limit: 51 }],
    ["list_orders", { limit: 2.5 }],
    ["list_orders", { status: "returned" }],
    ["list_customers", { search: "*" }],
    ["list_customers", { search: "name,other.gt.0" }],
    ["list_inbox", { tags: ["traveler"] }],
    ["get_order", { order_number: "LL-2026-1000\n" }],
    ["operations_brief", { filter: "test" }],
    ["sales_snapshot", JSON.parse('{"__proto__":{"test":true}}')],
    ["restock_plan", { constructor: "test" }],
    ["add_tracking_number", { order_number: "LL-2026-0001" }],
    ["mark_order_shipped", { order_number: "LL-2026-0001", carrier: "random" }],
    ["draft_inbox_reply", { message_id: "test", reply: " " }],
    ["draft_inbox_reply", { message_id: "test", reply: "a".repeat(4001) }],
    ...[null, "", "2500", 0, -10, 1.5, 2147483648, undefined, Number.NaN].map(value =>
      ["refund_order", { order_number: "LL-2026-0001", reason: "Error", amount_cents: value }] as const),
  ] as const)("rejects malformed %s parameters", (tool, input) => {
    expect(validToolInput(getTool(tool)!, input)).toBe(false);
  });
});
