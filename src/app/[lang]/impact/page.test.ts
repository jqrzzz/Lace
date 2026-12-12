import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "@/components/LocaleProvider";
import { locales, type Locale } from "@/lib/i18n";
import { getImpact } from "@/lib/lace/impact";
import GivingReport from "./page";

vi.mock("@/lib/lace/impact", () => ({ getImpact: vi.fn() }));
const fixture = {
  city: "Puebla", country: "México", latitude: 19.04, longitude: -98.2, quantity: 3,
  deliveredAt: "2026-03-24T00:00:00Z", story: null,
};

async function render(lang: Locale) {
  const children = await GivingReport({ params: Promise.resolve({ lang }) });
  const provider = { lang, children };
  return renderToStaticMarkup(createElement(LocaleProvider, provider));
}

describe.each(locales)("Giving report (%s)", lang => {
  const es = lang === "es";
  it("labels examples and links to a localized private request", async () => {
    vi.mocked(getImpact).mockResolvedValueOnce({ demo: true, entries: [fixture] });
    const html = await render(lang);
    expect(html).toContain(es ? "Informe de ejemplo" : "Sample report");
    expect(html).toContain("data-nosnippet");
    expect(html).toContain('href="' + (es ? "/es" : "") + '/contact?subject=church"');
    expect(html).not.toContain(es ? "Voces de la comunidad" : "Community voices");
  });
  it("includes a published story only as text", async () => {
    vi.mocked(getImpact).mockResolvedValueOnce({ demo: false, entries: [{ ...fixture, story: "<b>Gracias</b>" }] });
    const html = await render(lang);
    expect(html).toContain("&lt;b&gt;Gracias&lt;/b&gt;");
    expect(html).not.toContain("data-nosnippet");
  });
  it("keeps an empty live report and unavailable report distinct", async () => {
    vi.mocked(getImpact).mockResolvedValueOnce({ demo: false, entries: [] }).mockRejectedValueOnce(Error("offline"));
    const empty = await render(lang);
    const unavailable = await render(lang);
    expect(empty).toContain(es ? "Aún no hay" : "No deliveries");
    expect(unavailable).toContain(es ? "no está disponible" : "temporarily unavailable");
    expect(empty + unavailable).not.toContain("<table");
    expect(unavailable).not.toContain("offline");
  });
});
