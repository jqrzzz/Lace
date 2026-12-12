import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ContactPage, { metadata } from "./page";
import { SUPPORT_EMAIL } from "@/app/api/contact/message";

const { email, db } = vi.hoisted(() => ({ email: vi.fn(), db: vi.fn() }));
vi.mock("@/lib/email", () => ({ isEmailConfigured: email }));
vi.mock("@/lib/db", () => ({ isLaceDbConfigured: db }));

async function render(subject?: string | string[]) {
  return renderToStaticMarkup(await ContactPage({ searchParams: Promise.resolve({ subject }) }));
}

beforeEach(() => {
  email.mockReturnValue(false);
  db.mockReturnValue(false);
});

describe("Contact page", () => {
  it("provides a local draft and a direct email option in preview", async () => {
    const html = await render("press");
    expect(html).toContain("Prepare email draft");
    expect(html).toContain("Press / Media");
    expect(html).toContain(`mailto:${SUPPORT_EMAIL}`);
    expect(html).toContain("/traveler/contribute");
    const json = html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)?.[1];
    expect(JSON.parse(json!)).toMatchObject({
      "@type": "ContactPage", url: metadata.alternates?.canonical, mainEntity: { email: SUPPORT_EMAIL },
    });
  });

  it.each([[true, false], [false, true], [true, true]])("allows direct delivery with DB %s and email %s", async (database, delivery) => {
    db.mockReturnValue(database);
    email.mockReturnValue(delivery);
    const html = await render("wholesale");
    expect(html).toContain("Send message");
    expect(html).not.toContain("Prepare email draft");
    expect(html).toMatch(/selected="">Wholesale Inquiry/);
  });

  it("keeps unrecognized subject text out of the form", async () => {
    const html = await render("arbitrary-subject");
    expect(html).toMatch(/selected="">Product Question/);
    expect(html).not.toContain("arbitrary-subject");
  });
});
