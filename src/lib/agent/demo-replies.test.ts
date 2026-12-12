import { describe, expect, it } from "vitest";
import { pickFollowups } from "../concierge-followups";
import { getDemoReply } from "./demo-replies";
import { answerText, buildConciergeSystemPrompt, BUSINESS_FACTS, FAQ } from "./knowledge";

const ask = (text: string) => getDemoReply("concierge", text);

describe("Vela storefront guidance", () => {
  it("does not claim a draft or refund was created in a disconnected console", () => {
    expect(getDemoReply("agent", "draft and refund")).toContain("No action was taken");
  });

  it("keeps every FAQ and follow-up reachable in demo mode", () => {
    const answers = FAQ.map(answerText);
    for (const question of FAQ) {
      const reply = ask(question.q);
      expect(reply, question.q).toBe(answerText(question));
      for (const chip of pickFollowups(question.q, reply)) {
        expect(answers, chip).toContain(ask(chip));
      }
    }
  });

  it("distinguishes destinations from delivery addresses", () => {
    expect(ask("Can I pre-order the Bogotá veil?")).toContain("preview");
    expect(ask("How much is the Bogota veil?")).toBe(ask("Traveler Collection"));
    expect(ask("Do you ship to Manila?")).toBe(BUSINESS_FACTS.shipping);
    expect(ask("Can I save on shipping?")).toBe(BUSINESS_FACTS.shipping);
    expect(ask("How fast is shipping?")).toContain("$5.99");
    expect(ask("How long does delivery take?")).toContain("$75 or more");
  });

  it("routes contributors and collectors to different actions", () => {
    const contribute = ask("How can I contribute to the Traveler Collection?");
    expect(contribute).toContain("privately");
    expect(contribute).toContain("/traveler/contribute");
    expect(ask("Where are my saved Manila designs?")).toContain("this browser");
    expect(ask("How do I save a Traveler veil?")).toContain("passport");
  });

  it("doesn't match generic words or partial words in questions", () => {
    expect(ask("What does your return policy say?")).toContain("14 days");
    expect(ask("How big are the veils?")).toContain("one size");
    expect(ask("How do I wash it?")).toContain("cold water");
    expect(ask("What is the history of worship?")).toContain("/contact");
  });

  it("gives live chat the same guidance without unsupported promises", () => {
    const prompt = buildConciergeSystemPrompt();
    expect(prompt).toContain(BUSINESS_FACTS.shipping);
    expect(prompt).toContain(BUSINESS_FACTS.returns);
    expect(prompt).toContain("/traveler/contribute");
    expect(prompt).toContain("church endorsement");
    expect(prompt).not.toMatch(/30-day|\$50\+|\$14 flat|free returns/);
  });
});
