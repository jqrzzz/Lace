import { expect, it } from "vitest";
import { examples, projectRun } from "@/lib/lace/sourcing";
import { quoteRequest, trialCSV } from "./download";

it("keeps private trial rates and fees out of maker requests", () => {
  const trial = { ...examples.traveler, price: "71.12", gift: "12.37", goal: "32.09" };
  const run = projectRun("traveler", trial)!;
  const csv = trialCSV("traveler", trial, run);
  const request = quoteRequest("traveler", trial, run);
  expect(csv).toContain("Suggested retail");
  expect(request).toContain("rosette");
  expect(request).toContain("location name");
  expect(request).not.toMatch(/margin|fee rate/i);
  for (const sensitive of [trial.price, trial.gift, trial.goal]) {
    expect(csv).toContain(sensitive);
    expect(request).not.toContain(sensitive);
  }
});
