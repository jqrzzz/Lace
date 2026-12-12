import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BUSINESS_FACTS, FAQ, POLICIES } from "@/lib/agent/knowledge";
import FAQPage, { metadata } from "./page";

describe("Customer questions", () => {
  it("includes every visible answer once in the FAQ schema, including with JavaScript off", () => {
    const html = renderToStaticMarkup(FAQPage());
    const json = html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)?.[1];
    const schema = JSON.parse(json!);
    expect(schema).toMatchObject({ "@type": "FAQPage", url: metadata.alternates?.canonical });
    expect(schema.mainEntity).toHaveLength(FAQ.length);
    expect(html.match(/<h3>/g)).toHaveLength(FAQ.length);
    for (const { q, a } of FAQ) {
      expect(schema.mainEntity).toContainEqual({
        "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a },
      });
      const question = renderToStaticMarkup(createElement("h3", null, q));
      const answer = renderToStaticMarkup(createElement("p", null, a));
      expect(html).toContain(question + answer);
    }
  });

  it("keeps shipping and care answers reachable directly from site links", () => {
    const html = renderToStaticMarkup(FAQPage());
    for (const id of ["shipping", "fit", "care", "traveler", "giving"]) {
      expect(html).toContain(`href="#${id}"`);
      const section = html.split(`<section id="${id}"`)[1].split("</section>")[0];
      expect(section).toContain("<h3>");
      if (id === "shipping") expect(section).toContain(BUSINESS_FACTS.shipping);
      if (id === "care") expect(section).toContain("Hand wash");
    }
  });

  it("keeps the gift commitment consistent with checkout", () => {
    expect(POLICIES.gift_matching).toContain(BUSINESS_FACTS.mission);
    const copy = [...POLICIES.gift_matching, ...FAQ.map(entry => entry.a)].join(" ");
    expect(copy).not.toMatch(/double|(?:two|2) veils gifted|give two/i);
  });
});
