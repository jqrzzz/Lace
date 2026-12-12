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
    expect(html.match(/>BOGOTÁ<\/textPath>/g)).toHaveLength(2);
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
    expect(html).toContain(">GUADALAJARA</textPath>");
    expect(html).toContain("Marfil · Sol de la mañana");
  });

  it.each(Object.keys(threads) as Thread[])("renders %s lettering and motif without recoloring the rosette", thread => {
    for (const { slug, detail, finish } of EDITIONS) {
      const html = renderToStaticMarkup(createElement(HemArt, {
        lang: "en", slug, embroidery: { thread, name: "Luz & María", note: "22 · vi · 20" },
      }));
      expect(html).toContain(">LUZ &amp; MARÍA</textPath>");
      expect(html).toContain(">22 · VI · 20</textPath>");
      expect(html).toContain(threads[thread].edge);
      expect(html).toContain("/brand/rosette.svg");
      expect(html).toContain(`19 mm Lace by La Luz rosette pendant with a ${finishes[finish].en.toLowerCase()} finish`);
      expect(html).toContain(`data-finish="${finish}"`);
      if (thread === "gold") {
        expect(html).not.toContain("feColorMatrix");
      } else {
        expect(html).toContain("feColorMatrix");
        expect(html).toContain(`href="${detail}"`);
        expect(html).toContain("-motif)");
      }
    }
  });

  it.each(Object.keys(finishes) as Finish[])("can override the default pendant with %s in the enlarged view", finish => {
    for (const { slug } of EDITIONS) {
      const html = renderToStaticMarkup(createElement(HemArt, { lang: "es", slug, finish, detail: "rosette" }));
      expect(html).toContain(`data-finish="${finish}"`);
      expect(html).toContain(finishes[finish].es + " · 19 mm");
      expect(html).not.toContain("etiqueta de tela");
    }
  });

  it("allows a motif on its own without restoring the original city", () => {
    const html = renderToStaticMarkup(createElement(HemArt, {
      lang: "es", slug: "nairobi", embroidery: { thread: "silver", name: " ", note: "" },
    }));
    expect(html).not.toContain("<textPath");
    expect(html).toContain("Acacia · Plata");
  });
});
