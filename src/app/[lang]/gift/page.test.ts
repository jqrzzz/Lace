import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { sanitizeGiftMessage } from "@/app/api/checkout/stripe";
import { GIFT_MESSAGE_MAX } from "@/lib/cart";
import { LocaleProvider } from "@/components/LocaleProvider";
import { blank, dedication, readNote } from "./message";
import GiftPage, { generateMetadata } from "./page";

describe("Gift dedications", () => {
  it.each(["en", "es"] as const)("previews and prints the %s card without collecting a delivery address", async lang => {
    const params = Promise.resolve({ lang });
    const children = await GiftPage({ params });
    const provider = { lang, children };
    const html = renderToStaticMarkup(createElement(LocaleProvider, provider));
    expect(html).toContain(lang === "es" ? "Unas palabras" : "A few words");
    expect(html).toContain(lang === "es" ? "Imprimir o guardar PDF" : "Print or save PDF");
    expect(html).toContain(lang === "es" ? "Usar en el carrito" : "Use as cart note");
    expect(html.match(/aria-pressed=/g)).toHaveLength(3);
    expect(html).not.toContain("<form");
    expect(html).not.toContain("email");
    expect(html).toContain("0/250");
    const metadata = await generateMetadata({ params });
    expect(metadata.alternates?.canonical).toMatch(lang === "es" ? /\/es\/gift$/ : /\.com\/gift$/);
  });

  it("counts the whole note, leaves blank messages out and preserves checkout punctuation", () => {
    const fields = { to: "  Mamá ", message: " \n Gracias    por tanto. ", from: " Elena  " };
    const value = dedication(fields, "es");
    expect(value.note).toBe("Para Mamá,\nGracias por tanto.\n— Elena");
    expect(value.ready).toBe(true);
    expect(sanitizeGiftMessage(value.note)).toBe("Para Mamá, Gracias por tanto. — Elena");
    expect(dedication(readNote(value.note), "en").note).toBe(value.note);
    expect(dedication({ ...fields, message: "   " }, "en").ready).toBe(false);
    expect(dedication(blank, "es").note).toBe("");
  });

  it("requires reducing an overlong dedication instead of silently truncating a signature", () => {
    const message = "x".repeat(GIFT_MESSAGE_MAX);
    expect(dedication({ ...blank, message }, "en")).toMatchObject({ remaining: 0, ready: true });
    expect(dedication({ ...blank, message, from: "Ana" }, "en")).toMatchObject({ remaining: -6, ready: false });
  });

  it("preserves unrelated freeform notes, including multiline text and dashes", () => {
    for (const message of ["De corazón", "— A memory", "For you,\nwith love\nfrom both of us", "For you,"]) {
      expect(readNote(message)).toMatchObject({ ...blank, message });
    }
    expect(readNote("For Mary,\nThank you.")).toMatchObject({ to: "Mary", message: "Thank you.", from: "" });
    expect(readNote("Thank you.\n— María")).toMatchObject({ to: "", message: "Thank you.", from: "María" });
  });
});
