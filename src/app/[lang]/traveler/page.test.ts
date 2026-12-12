import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "@/components/LocaleProvider";
import { absoluteUrl } from "@/lib/seo";
import { EDITIONS } from "@/lib/traveler";
import TravelerPage, { generateMetadata } from "./page";
import EditionPage, { generateMetadata as editionMetadata } from "./[slug]/page";
import PassportPage, { generateMetadata as passportMetadata } from "./passport/page";
import ContributionForm from "./contribute/ContributionForm";
import { contributionInput, prepareDraft } from "./contribute/draft";

function spanish(children: ReactNode) {
  const props = { lang: "es", children } as const;
  return renderToStaticMarkup(createElement(LocaleProvider, props));
}

describe("Traveler pages in Mexican Spanish", () => {
  const params = Promise.resolve({ lang: "es" });

  it("links to Spanish destinations and the Spanish lookbook", async () => {
    const html = spanish(await TravelerPage({ params }));
    expect(html).toContain("Catálogo (PDF)");
    expect(html).toContain('href="/brand/coleccion-viajera.pdf"');
    expect(html).toContain('href="/es/traveler/passport"');
    expect(html).toContain('href="/es/traveler/contribute"');
    expect(html).toContain('href="/es/shop"');
    expect(html).toContain("Las imágenes son ilustrativas");
    for (const item of EDITIONS) {
      expect(html).toContain(`href="/es${item.href}"`);
      expect(html).toContain(absoluteUrl("/es" + item.href));
    }
    expect(await generateMetadata({ params })).toMatchObject({
      alternates: { canonical: absoluteUrl("/es/traveler") },
      openGraph: { locale: "es_MX", images: [{ url: absoluteUrl("/es/traveler/opengraph-image") }] },
    });
  });

  it("cycles through every destination and localizes the gallery, print card and structured data", async () => {
    for (const [index, item] of EDITIONS.entries()) {
      const props = { params: Promise.resolve({ lang: "es", slug: item.slug }) };
      const html = spanish(await EditionPage(props));
      const next = EDITIONS[(index + 1) % EDITIONS.length];
      expect(html).toContain(`href="/es${next.href}"`);
      expect(html).toContain(`href="/es/journey#${item.communityId}"`);
      expect(html).toContain("Guardar en el pasaporte");
      expect(html).toContain("Imprimir tarjeta de recuerdo");
      expect(html).toContain("Dije de la colección");
      expect(html).toContain("19 mm");
      expect(html).toContain(`data-finish="${item.finish}"`);
      expect(html).not.toContain("Etiqueta tejida");
      expect(html).toContain("Un recuerdo de este lugar");
      expect(html).toContain("El velo aún no está a la venta");
      expect(html).toContain('"inLanguage":"es-MX"');
      expect(html).toContain(absoluteUrl("/#organization"));
      expect(html).not.toContain(item.story);
      const url = absoluteUrl("/es" + item.href);
      expect(await editionMetadata(props)).toMatchObject({
        alternates: { canonical: url, languages: { es: url, en: absoluteUrl(item.href) } },
        openGraph: { images: [{ url: url + "/opengraph-image" }] },
      });
    }
  });

  it("keeps the passport private and explains browser-only storage", async () => {
    const html = spanish(await PassportPage({ params }));
    expect(html).toContain("Tus favoritos se guardan solo en este navegador y dispositivo");
    expect(html).toContain("sello por conseguir");
    expect((await passportMetadata({ params })).robots).toMatchObject({ index: false });
  });
});

describe("Traveler contributions", () => {
  function form() {
    const data = new FormData();
    for (const [name, value] of Object.entries({
      name: "Ana", email: "ana@example.com", church: "Iglesia del barrio",
      city: "Bogotá", country: "Colombia", motif: "Una flor", story: "Recuerdo la luz del patio.", consent: "on",
    })) data.set(name, value);
    return data;
  }

  it("labels local drafts and direct submissions distinctly", () => {
    const local = spanish(createElement(ContributionForm, { canSend: false }));
    expect(local).toContain("Preparar borrador");
    expect(local).toContain('href="/es/privacy"');
    expect(local).toContain("revisar mi mensaje en privado");
    const direct = spanish(createElement(ContributionForm, { canSend: true }));
    expect(direct).toContain("Enviar para revisión");
    expect(direct).not.toContain("Preparar borrador");
  });

  it.each(["motif", "story"] as const)("preserves only the selected %s and permission for private review", kind => {
    const input = contributionInput(form(), kind);
    const es = prepareDraft(input, "es");
    expect(es.subject).toContain("Colección Viajera");
    expect(es.body).toContain(kind === "story" ? "Recuerdo la luz del patio." : "Una flor");
    expect(es.body).not.toContain(kind === "story" ? "Una flor" : "Recuerdo la luz del patio.");
    expect(es.body).toContain("Pídanme permiso antes de publicarlo o usarlo en un diseño.");
    expect(es.body).toContain("Ana\nana@example.com");
    expect(prepareDraft(input, "en").body).toContain("Permission for private review and follow-up only.");
  });

  it("localizes errors and never prepares a draft without consent", () => {
    const data = form();
    data.delete("consent");
    expect(prepareDraft(contributionInput(data, "story"), "es")).toEqual({
      error: "Confirma que podemos revisar tu propuesta en privado.",
    });
  });
});
