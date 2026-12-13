import { expect, it } from "vitest";
import { examples, projectRun } from "@/lib/lace/sourcing";
import { quoteRequest, trialCSV } from "./download";

it("keeps private trial rates and fees out of maker requests", () => {
  const trial = { ...examples.traveler, tooling: "42.71", tab: "129.94", price: "71.12", gift: "12.37", goal: "32.09" };
  const run = projectRun("traveler", trial)!;
  const csv = trialCSV("traveler", trial, run);
  const request = quoteRequest("traveler", trial, run);
  expect(csv).toContain("Suggested retail");
  expect(request).toContain("rosette");
  expect(request).toContain("19 mm pendant");
  expect(request).toContain("Gold tone");
  expect(request).toContain("weight in grams");
  expect(request).toContain("eyelets");
  expect(request).toContain("on the shoulders");
  expect(request).toContain("collarbone");
  expect(request).toContain("shoulder blades");
  expect(csv).toContain("Gold tone");
  expect(csv).toContain("Pendants ordered");
  expect(request).toContain("Embroider only the small motif");
  expect(request).toContain("Keep the fabric free of text");
  expect(csv).toContain("Embroidery per veil");
  expect(request).not.toMatch(/margin|fee rate/i);
  for (const sensitive of [trial.price, trial.gift, trial.goal, trial.tooling, trial.tab]) {
    expect(csv).toContain(sensitive);
    expect(request).not.toContain(sensitive);
  }
});
