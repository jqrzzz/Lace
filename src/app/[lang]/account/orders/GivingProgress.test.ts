import { expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import GivingProgress, { giftSummary } from "./GivingProgress";

const gifts = [
  { quantity: 2, status: "pending", delivered_at: null, verified: false },
  { quantity: 1, status: "allocated", delivered_at: null, verified: false },
  { quantity: 3, status: "shipped", delivered_at: null, verified: false },
  { quantity: 4, status: "delivered", delivered_at: "2026-03-02T00:00:00Z", verified: true },
  { quantity: 2, status: "delivered", delivered_at: "2026-01-22T00:00:00Z", verified: false },
] as const;

it("counts veils by stage, excluding verified arrivals from unverified ones", () => {
  expect(giftSummary([...gifts])).toEqual({
    totals: { pending: 2, allocated: 1, shipped: 3, delivered: 2, verified: 4 },
    latest: "2026-03-02T00:00:00Z",
  });
});

it("distinguishes confirmed deliveries from recorded arrivals in both languages", () => {
  const en = renderToStaticMarkup(createElement(GivingProgress, { gifts: [...gifts], lang: "en" }));
  const es = renderToStaticMarkup(createElement(GivingProgress, { gifts: [...gifts], lang: "es" }));
  expect(en).toContain("Delivery verified");
  expect(en).toContain("Arrival recorded");
  expect(es).toContain("Con entrega verificada");
  expect(es).toContain("Con entrega registrada");
  expect(en).toContain("March 2, 2026");
});
