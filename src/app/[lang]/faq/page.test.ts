import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "@/components/LocaleProvider";
import { BUSINESS_FACTS, FAQ, POLICIES } from "@/lib/agent/knowledge";
import { locales, type Locale } from "@/lib/i18n";
import FAQPage, { generateMetadata } from "./page";
import { preguntas } from "./questions.es";

async function render(lang: Locale) {
  const props = { params: Promise.resolve({ lang }) };
  const children = await FAQPage(props);
  const provider = { lang, children };
  const html = renderToStaticMarkup(createElement(LocaleProvider, provider));
  return { html, meta: await generateMetadata(props) };
}

describe.each(locales)("Customer questions (%s)", lang => {
  const es = lang === "es";

  it("includes every visible answer once in the localized server-rendered FAQ schema", async () => {
    const { html, meta } = await render(lang);
    const json = html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)?.[1];
    const schema = JSON.parse(json!);
    expect(schema).toMatchObject({
      "@type": "FAQPage", url: meta.alternates?.canonical, inLanguage: es ? "es-MX" : "en-US",
    });
    expect(new URL(schema.url).pathname).toBe(es ? "/es/faq" : "/faq");
    expect(schema.mainEntity).toHaveLength(FAQ.length);
    expect(html.match(/<h3>/g)).toHaveLength(FAQ.length);
    for (const { q, a } of es ? preguntas : FAQ) {
      expect(schema.mainEntity).toContainEqual({
        "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a },
      });
      const question = renderToStaticMarkup(createElement("h3", null, q));
      const answer = renderToStaticMarkup(createElement("p", null, a));
      expect(html).toContain(question + answer);
    }
  });

  it("keeps the same questions by topic, destination links and shipping limits", async () => {
    const { html } = await render(lang);
    for (const id of ["shipping", "fit", "care", "traveler", "giving"]) {
      expect(html).toContain(`href="#${id}"`);
      const section = html.split(`<section id="${id}"`)[1].split("</section>")[0];
      const questions = FAQ.filter(item => item.topic === id);
      expect(section.match(/<h3>/g)).toHaveLength(questions.length);
      for (const { link } of questions) {
        if (link) expect(section).toContain(`href="${es ? "/es" : ""}${link.href}"`);
      }
      if (id === "shipping") {
        expect(section).toContain(es ? "Estados Unidos" : BUSINESS_FACTS.shipping);
        expect(section).toContain("$5.99");
        expect(section).toContain("$75");
        expect(section).toContain(es ? "14 días" : "14 days");
      }
      if (id === "fit") {
        expect(section).toContain(es ? "clavículas" : "collarbone");
        expect(section).toContain(es ? "omóplatos" : "shoulder blades");
      }
      if (id === "traveler") {
        expect(section).toContain(es ? "tarjeta de recuerdo" : "keepsake card");
        expect(section).toContain("19 mm");
      }
      if (id === "care") expect(section).toContain(es ? "Lávalo a mano" : "Hand wash");
    }
  });

  it("keeps the gift commitment consistent with checkout", async () => {
    expect(POLICIES.gift_matching).toContain(BUSINESS_FACTS.mission);
    const { html } = await render(lang);
    expect(html).toContain(es ? "Por cada velo que compras, regalamos uno." : BUSINESS_FACTS.mission);
    expect(html).not.toMatch(/double|(?:two|2) veils gifted|give two|regalamos dos|doble/i);
  });
});
