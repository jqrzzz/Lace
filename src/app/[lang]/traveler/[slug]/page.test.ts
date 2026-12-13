import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "@/components/LocaleProvider";
import { TRAVELER_PRICE } from "@/lib/collections";
import { EDITIONS } from "@/lib/traveler";
import EditionPage from "./page";

describe("Traveler edition previews", () => {
  it.each(["en", "es"] as const)("shows a price estimate and links back to the correct globe pin in %s", async lang => {
    for (const { slug } of EDITIONS) {
      const children = await EditionPage({ params: Promise.resolve({ lang, slug }) });
      const provider = { lang, children };
      const html = renderToStaticMarkup(createElement(LocaleProvider, provider));
      expect(html).toContain(`href="${lang === "es" ? "/es" : ""}/traveler?church=series-${slug}#atlas"`);
      expect(html).toContain('href="#hem"');
      expect(html).toContain('id="hem"');
      expect(html).toContain(lang === "es" ? "El nombre de la ciudad queda en la tarjeta" : "The city name goes on the keepsake card");
      expect(html).toContain(lang === "es" ? "Precio estimado" : "Estimated price");
      expect(html).toContain(`$${TRAVELER_PRICE} USD`);
      expect(html).toContain('"@type":"CreativeWork"');
      expect(html).not.toContain('"@type":"Offer"');
      expect(html).not.toContain('"@type":"Product"');
    }
  });
});
