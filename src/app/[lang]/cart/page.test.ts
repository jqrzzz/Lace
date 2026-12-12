import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { useLocale } from "@/components/LocaleProvider";
import CartDrawer from "@/components/layout/CartDrawer";
import type { Locale } from "@/lib/i18n";
import { paidSessionId } from "@/app/api/checkout/stripe";
import OrderSuccessPage, { generateMetadata } from "../order/success/page";
import CartPage from "./page";

vi.mock("@/components/LocaleProvider", () => ({ useLocale: vi.fn() }));
vi.mock("@/app/api/checkout/stripe", () => ({ paidSessionId: vi.fn() }));
vi.mock("@/lib/cart", () => ({
  GIFT_MESSAGE_MAX: 250,
  useCart: () => ({
    items: [{
      productId: "grace-veil", name: "Grace Veil", slug: "grace-veil", gradient: "",
      color: "Ivory", price: 49, quantity: 1, stock: 1,
    }],
    isGift: true,
    giftMessage: "Para mamá",
    totalPrice: () => 49,
    totalItems: () => 1,
  }),
}));

function render(lang: Locale, children: ReactNode) {
  vi.mocked(useLocale).mockReturnValue(lang);
  return renderToStaticMarkup(children);
}

describe("Bilingual cart and order status", () => {
  it("localizes the cart and drawer without translating the variant key or changing USD amounts", () => {
    const en = render("en", createElement(CartPage));
    expect(en).toContain('href="/product/grace-veil?color=Ivory"');
    expect(en).toContain("$54.99");
    expect(en).toContain("Para mamá");

    const es = render("es", createElement(CartPage));
    expect(es).toContain("$54.99 USD");
    expect(es).toContain("Mensaje para el regalo");
    expect(es).toContain("Para mamá");
    const drawer = render("es", createElement(CartDrawer));
    expect(drawer).toContain('href="/es/cart"');
    for (const html of [es, drawer]) {
      expect(html).toContain('href="/es/product/grace-veil?color=Ivory"');
      expect(html).toContain("Velo Grace");
      expect(html).toContain("Marfil");
      expect(html).toMatch(/<button[^>]+aria-label="Aumentar cantidad[^>]+disabled/);
    }
  });

  it("keeps Spanish payment status private and gives different next steps for unverified and paid orders", async () => {
    const params = Promise.resolve({ lang: "es" });
    const searchParams = Promise.resolve({ session_id: "cs_test_123" });
    expect(await generateMetadata({ params })).toMatchObject({
      title: "Estado del pedido", robots: { index: false, follow: false },
    });
    vi.mocked(paidSessionId).mockResolvedValueOnce(null);
    const pending = render("es", await OrderSuccessPage({ params, searchParams }));
    expect(pending).toContain("Pago sin confirmar");
    expect(pending).toContain('href="/es/cart"');
    expect(pending).toContain('href="/es/contact"');

    vi.mocked(paidSessionId).mockResolvedValueOnce("cs_test_123");
    const paid = render("es", await OrderSuccessPage({ params, searchParams }));
    expect(paid).toContain("Tu pago está confirmado.");
    expect(paid).toContain('href="/es/mission"');
    expect(paid).not.toContain("cs_test_123");
  });
});
