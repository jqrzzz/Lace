import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "@/components/LocaleProvider";
import { locales } from "@/lib/i18n";
import { EDITIONS } from "@/lib/traveler";
import StoryPage from "./page";
import FounderPage from "../founder/page";
import MissionPage from "../mission/page";
import JourneyPage from "../journey/page";
import CentennialPage from "../centennial/page";

describe.each(locales)("Family album (%s)", lang => {
  const es = lang === "es";
  const prefix = es ? "/es" : "";
  const params = Promise.resolve({ lang });
  function render(children: ReactNode) {
    const props = { lang, children };
    return renderToStaticMarkup(createElement(LocaleProvider, props));
  }

  it("identifies the family photograph and connects the letter to the gift card", async () => {
    const album = render(await StoryPage({ params }));
    expect(album).toContain(es ? "Archivo familiar" : "Family archive");
    expect(album).toContain('aria-haspopup="dialog"');
    expect(album).toContain('href="' + prefix + '/founder"');
    const letter = render(await FounderPage({ params }));
    expect(letter).toContain('href="#letter"');
    expect(letter).toContain('id="letter"');
    expect(letter).toContain('href="' + prefix + '/gift"');
  });

  it("distinguishes the commemorative pendant preview from the catalog", async () => {
    const html = render(await CentennialPage({ params }));
    expect(html).toContain(es ? "Avance del diseño" : "Design preview");
    expect(html).toContain("19 mm");
    expect(html).toContain('src="/images/pendant/gold.webp"');
    expect(html).toContain(es ? "van en la tarjeta de recuerdo" : "keepsake card carries the dates");
    expect(html).toContain('href="' + prefix + '/shop"');
  });

  it("keeps sample stories addressable and separate from the giving report", async () => {
    const html = render(await JourneyPage({ params }));
    expect(html).toContain(es ? "No representan entregas confirmadas" : "don’t represent confirmed deliveries");
    expect(html).toContain("data-nosnippet");
    expect(html).toContain('href="' + prefix + '/impact"');
    for (const edition of EDITIONS) {
      expect(html).toContain('id="' + edition.communityId + '"');
      expect(html).toContain('href="' + prefix + edition.href + '"');
    }
    const mission = render(await MissionPage({ params }));
    expect(mission).toContain('href="' + prefix + '/contact?subject=church"');
    expect(mission).toContain('href="' + prefix + '/journey"');
  });
});
