import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "@/components/LocaleProvider";
import { HemArt } from "@/components/traveler/HemStudy";
import { finishes, type Finish } from "@/components/traveler/Pendant";
import { threads, type Thread } from "@/components/traveler/MetalThread";
import { EDITIONS, localizeEdition } from "@/lib/traveler";
import DesignPage, { generateMetadata } from "./page";

describe("Traveler design studio", () => {
  it.each(["en", "es"] as const)("starts from the atlas selection and localizes both the preview and print card in %s", async lang => {
    const params = Promise.resolve({ lang });
    const searchParams = Promise.resolve({ church: "series-bogota", design: "manila", name: "ignored-name", note: "ignored-note" });
    const provider = { lang, children: await DesignPage({ params, searchParams }) };
    const html = renderToStaticMarkup(createElement(LocaleProvider, provider));
    expect(html).toContain(">Bogotá</h2>");
    expect(html).not.toMatch(/<input|<textPath|inscription|inscripción/i);
    expect(html.match(/<fieldset/g)).toHaveLength(3);
    for (const edition of EDITIONS) expect(html).toContain(localizeEdition(edition, lang).motif);
    for (const thread of Object.values(threads)) expect(html).toContain(thread[lang]);
    for (const metal of Object.values(finishes)) expect(html).toContain(metal[lang]);
    expect(html).toContain(lang === "es" ? "Oro rosa · 19 mm" : "Rose gold · 19 mm");
    expect(html).toContain(lang === "es" ? "Rosa antiguo · Sampaguita" : "Dusty rose · Sampaguita");
    expect(html).toContain(lang === "es" ? "/es/traveler/manila" : "/traveler/manila");
    expect(html).not.toMatch(/ignored-name|ignored-note|<form/);
    const metadata = await generateMetadata({ params, searchParams });
    const url = new URL(String(metadata.alternates?.canonical));
    expect(url.pathname).toBe(lang === "es" ? "/es/design" : "/design");
    expect(url.search).toBe("");
  });

  it("only resolves known places and motifs from the query", async () => {
    const children = await DesignPage({
      params: Promise.resolve({ lang: "es" }),
      searchParams: Promise.resolve({ church: ["series-manila", "series-bogota"], design: "__proto__" }),
    });
    const html = renderToStaticMarkup(children);
    expect(html).toContain(">Guadalajara</h2>");
    expect(html).toContain("Marfil · Sol de la mañana");
  });

  it.each(Object.keys(threads) as Thread[])("retains the original stitches when choosing %s thread", thread => {
    for (const { slug, detail, finish, motif } of EDITIONS) {
      const html = renderToStaticMarkup(createElement(HemArt, {
        lang: "en", slug, thread, detail: "motif",
      }));
      expect(html).toContain(motif);
      expect(html).toContain(threads[thread].en.toLowerCase() + " thread");
      expect(html).toContain(`data-finish="${finish}"`);
      expect(html).not.toMatch(/<text|<foreignObject|-disc\)/);
      if (thread === "gold") {
        expect(html).not.toContain("feColorMatrix");
      } else {
        expect(html).toContain("feColorMatrix");
        expect(html).toContain(`href="${detail}"`);
        expect(html).toContain("-motif)");
      }
    }
  });

  it.each(Object.keys(finishes) as Finish[])("changes only the disc for a %s finish", finish => {
    for (const item of EDITIONS) {
      const html = renderToStaticMarkup(createElement(HemArt, { lang: "es", slug: item.slug, finish, detail: "rosette" }));
      expect(html).toContain(`data-finish="${finish}"`);
      expect(html).toContain(finishes[finish].es + " · 19 mm");
      expect(html.includes("-disc)")).toBe(item.finish !== finish);
      expect(html).not.toMatch(/-motif\)|<textPath|etiqueta de tela/);
    }
  });
});
