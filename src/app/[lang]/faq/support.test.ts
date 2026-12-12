import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "@/components/LocaleProvider";
import { locales } from "@/lib/i18n";
import * as press from "../press/page";
import * as privacy from "../privacy/page";
import * as returns from "../returns/page";
import * as terms from "../terms/page";

const pages = { privacy, terms, returns, press };

describe.each(locales)("Support information (%s)", lang => {
  const es = lang === "es";
  const prefix = es ? "/es" : "";

  for (const [route, page] of Object.entries(pages)) {
    it(`localizes /${route}, keeping policy details, anchors and download paths intact`, async () => {
      const props = { params: Promise.resolve({ lang }) };
      const provider = { lang, children: await page.default(props) };
      const html = renderToStaticMarkup(createElement(LocaleProvider, provider));
      const meta = await page.generateMetadata(props);
      expect(meta.openGraph?.locale).toBe(es ? "es_MX" : "en_US");
      expect(new URL(String(meta.alternates?.canonical)).pathname).toBe(`${prefix}/${route}`);
      expect(html).toContain("mailto:hello@lacebylaluz.com");
      for (const [, href] of html.matchAll(/<a [^>]*href="([^"]+)"/g)) {
        if (href.startsWith("#")) expect(html).toContain(`id="${href.slice(1)}"`);
        if (href.startsWith("/") && !href.startsWith("/brand/")) {
          expect(href.startsWith("/es/")).toBe(es);
        }
      }

      switch (route) {
        case "privacy":
          expect(html).toContain(es ? "30 días" : "30 days");
          expect(html).toContain(es ? "diciembre de 2026" : "December 2026");
          expect(html).toContain(es ? "OpenAI o Anthropic" : "OpenAI or Anthropic");
          break;
        case "terms":
          expect(html).toContain(es ? "dólares estadounidenses" : "US dollars");
          expect(html).toContain(es ? "abril de 2026" : "April 2026");
          expect(html).toContain(`${prefix}/faq#shipping`);
          break;
        case "returns":
          expect(html).toContain(es ? "14 días" : "14 days");
          expect(html).toContain(es ? "5 a 7 días hábiles" : "5–7 business days");
          expect(html).toContain(`${prefix}/faq#care`);
          break;
        case "press":
          expect(html).toContain(`${prefix}/contact?subject=press`);
          expect(html).toContain(es ? 'href="/brand/coleccion-viajera.pdf"' : 'href="/brand/traveler-collection.pdf"');
          expect(html).toContain(es ? "Descargar catálogo (PDF)" : "Traveler lookbook");
          expect(html).toContain(es ? "Cumbres andinas" : "Andean peaks");
          break;
      }
    });
  }
});
