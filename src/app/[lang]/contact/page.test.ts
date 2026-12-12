import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { contactMessage, SUPPORT_EMAIL } from "@/app/api/contact/message";
import { LocaleProvider } from "@/components/LocaleProvider";
import { locales, type Locale } from "@/lib/i18n";
import { contactErrorEs } from "./errorMessage";
import ContactPage, { generateMetadata } from "./page";

const { email, db } = vi.hoisted(() => ({ email: vi.fn(), db: vi.fn() }));
vi.mock("@/lib/email", () => ({ isEmailConfigured: email }));
vi.mock("@/lib/db", () => ({ isLaceDbConfigured: db }));

async function render(lang: Locale, subject?: string | string[]) {
  const params = Promise.resolve({ lang });
  const children = await ContactPage({ params, searchParams: Promise.resolve({ subject }) });
  const provider = { lang, children };
  return renderToStaticMarkup(createElement(LocaleProvider, provider));
}

beforeEach(() => {
  email.mockReturnValue(false);
  db.mockReturnValue(false);
});

describe.each(locales)("Contact page (%s)", lang => {
  const es = lang === "es";

  it("provides a local draft and a direct email option in preview", async () => {
    const html = await render(lang, "press");
    const metadata = await generateMetadata({ params: Promise.resolve({ lang }) });
    expect(html).toContain(es ? "Preparar borrador" : "Prepare email draft");
    expect(html).toContain(`value="Press / Media" selected="">${es ? "Prensa y medios" : "Press / Media"}`);
    expect(html).toContain(`mailto:${SUPPORT_EMAIL}`);
    expect(html).toContain(`href="${es ? "/es" : ""}/traveler/contribute"`);
    const json = html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)?.[1];
    const schema = JSON.parse(json!);
    expect(schema).toMatchObject({
      "@type": "ContactPage", url: metadata.alternates?.canonical, mainEntity: { email: SUPPORT_EMAIL },
      inLanguage: es ? "es-MX" : "en-US", name: es ? "Contacta al taller" : "Contact the studio",
    });
    expect(new URL(schema.url).pathname).toBe(es ? "/es/contact" : "/contact");
    expect(new URL(schema.mainEntity["@id"]).pathname).toBe("/");
  });

  it.each([[true, false], [false, true], [true, true]])("preserves API fields with DB %s and email %s", async (database, delivery) => {
    db.mockReturnValue(database);
    email.mockReturnValue(delivery);
    const html = await render(lang, "wholesale");
    expect(html).toContain(es ? "Enviar mensaje" : "Send message");
    expect(html).not.toContain(es ? "Preparar borrador" : "Prepare email draft");
    expect(html).toContain(`value="Wholesale Inquiry" selected="">${es ? "Ventas al mayoreo" : "Wholesale Inquiry"}`);
    expect(html).toContain(`href="${es ? "/es" : ""}/privacy"`);
    for (const name of ["name", "email", "message", "subject"]) expect(html).toContain(`name="${name}"`);
  });

  it("keeps unrecognized subject text out of the form", async () => {
    const html = await render(lang, "arbitrary-subject");
    expect(html).toContain(`selected="">${es ? "Consulta sobre un velo" : "Product Question"}`);
    expect(html).not.toContain("arbitrary-subject");
  });
});

it("handles validation, throttling and delivery errors in Spanish", () => {
  const sender = { name: "Luz", email: "luz@example.com" };
  expect(contactErrorEs(contactMessage({}).error)).toContain("nombre");
  expect(contactErrorEs(contactMessage({ name: sender.name }).error)).toContain("correo");
  expect(contactErrorEs(contactMessage(sender).error)).toContain("mensaje");
  expect(contactErrorEs(contactMessage({ ...sender, traveler: {} }).error)).toContain("iglesia");
  expect(contactErrorEs(undefined, 429)).toContain("minutos");
  expect(contactErrorEs("delivery failure", 503)).toContain(SUPPORT_EMAIL);
});

it.each(locales)("offers private church intake in %s", async lang => {
  email.mockReturnValue(true);
  const html = await render(lang, "church");
  expect(html).toContain('value="Church veil request" selected=""');
  expect(html).toContain(lang === "es" ? "Preparar borrador" : "Prepare email draft");
  for (const key of ["church", "city", "country", "name", "email", "quantity", "consent"]) {
    expect(html).toContain('name="' + key + '"');
  }
  expect(html).not.toContain('name="message"');
  db.mockReturnValue(true);
  expect(await render(lang, "church")).toContain(lang === "es" ? "Enviar solicitud" : "Send request");
});
