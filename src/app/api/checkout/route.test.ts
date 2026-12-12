import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { makeMockDb } from "@/test/supabase-mock";
import { consumeCheckout, rememberCheckout } from "@/lib/checkout-cart";
import { paidSessionId, sanitizeGiftMessage } from "./stripe";
import { POST } from "./route";

const { getLaceDb, create, retrieve } = vi.hoisted(() => ({
  getLaceDb: vi.fn(),
  create: vi.fn(),
  retrieve: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ getLaceDb }));
vi.mock("stripe", () => ({
  default: class MockStripe {
    checkout = { sessions: { create, retrieve } };
  },
}));

beforeEach(() => {
  vi.stubEnv("STRIPE_SECRET_KEY", "mock");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", "mock");
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://store.example");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

describe("sanitizeGiftMessage", () => {
  it("returns empty string for non-string input", () => {
    expect(sanitizeGiftMessage(undefined)).toBe("");
    expect(sanitizeGiftMessage(null)).toBe("");
    expect(sanitizeGiftMessage(42)).toBe("");
    expect(sanitizeGiftMessage({})).toBe("");
  });

  it("trims and collapses internal whitespace", () => {
    expect(sanitizeGiftMessage("  hello   sister \n\n world ")).toBe(
      "hello sister world",
    );
  });

  it("caps length at 250 characters", () => {
    const long = "a".repeat(400);
    expect(sanitizeGiftMessage(long)).toHaveLength(250);
  });

  it("preserves a normal message unchanged", () => {
    const msg = "For my sister, on your confirmation — wear it in joy.";
    expect(sanitizeGiftMessage(msg)).toBe(msg);
  });
});

const id = "cs_test_123";
const item = {
  productId: "grace-veil", color: "Ivory", quantity: 2,
  price: 1, name: "Visitor's name", slug: "grace-veil", gradient: "",
};
const cart = { items: [item], isGift: true, giftMessage: "For  Mom" };

function submit(items = [item], locale?: string) {
  return POST(new NextRequest("https://store.example/api/checkout", {
    method: "POST",
    headers: { origin: "https://untrusted.example" },
    body: JSON.stringify({ ...cart, items, locale }),
  }));
}

function catalog(stock: number, sku = "LL-IVO") {
  const product = {
    slug: "grace-veil", name: "Grace Veil", price_cents: 4900,
    product_variants: [{ sku, variant_name: "Ivory", stock }],
  };
  const mock = makeMockDb({ selects: { products: { data: [product] } } });
  getLaceDb.mockReturnValue(mock.db);
  return mock;
}

describe("checkout", () => {
  it("keeps the gift and uses the active catalog price, SKU and canonical return URL", async () => {
    const { calls } = catalog(2);
    create.mockResolvedValue({ id, url: "https://checkout.example/" });
    const response = await submit();
    expect(await response.json()).toEqual({ sessionId: id, url: "https://checkout.example/" });
    expect(calls[0].filters).toEqual({ active: true, slug: ["grace-veil"] });
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      payment_intent_data: { metadata: { store: "lace" } },
      line_items: [{
        price_data: expect.objectContaining({
          unit_amount: 4900,
          product_data: expect.objectContaining({
            name: "Grace Veil",
            metadata: { product_id: "grace-veil", color: "Ivory", sku: "LL-IVO" },
          }),
        }),
        quantity: 2,
      }],
      metadata: {
        store: "lace", total_veils: "2", gifted_veils: "2",
        is_gift: "true", gift_message: "For Mom",
      },
      success_url: "https://store.example/order/success?session_id={CHECKOUT_SESSION_ID}",
    }));
  });

  it("uses Spanish checkout while keeping the original variant and price", async () => {
    catalog(2);
    create.mockResolvedValue({ id, url: "https://checkout.example/" });
    expect((await submit([item], "es")).status).toBe(200);
    expect(create.mock.calls[0][0]).toMatchObject({
      locale: "es",
      line_items: [{ price_data: { unit_amount: 4900, product_data: {
        description: "Color: Marfil · Talla única", metadata: { color: "Ivory", sku: "LL-IVO", canonical_name: "Grace Veil" },
      } } }],
      success_url: "https://store.example/es/order/success?session_id={CHECKOUT_SESSION_ID}",
      cancel_url: "https://store.example/es/cart",
    });
  });

  it("fails closed when the store or its active catalog is offline", async () => {
    getLaceDb.mockReturnValueOnce(null);
    expect((await submit()).status).toBe(503);
    getLaceDb.mockReturnValueOnce(makeMockDb({
      selects: { products: { data: null, error: "offline" } },
    }).db);
    expect((await submit()).status).toBe(503);
    expect(create).not.toHaveBeenCalled();
  });

  it("rejects unavailable, excessive, duplicate and fractional lines", async () => {
    catalog(2, " ");
    expect((await submit()).status).toBe(409);
    catalog(0);
    expect((await submit()).status).toBe(409);
    catalog(1);
    expect((await submit()).status).toBe(409);
    catalog(2);
    expect((await submit([item, item])).status).toBe(409);
    expect((await submit([{ ...item, quantity: 1.9 }])).status).toBe(400);
    expect((await submit([{ ...item, color: "Missing" }])).status).toBe(409);
    expect(create).not.toHaveBeenCalled();
  });
});

describe("returning from Stripe", () => {
  it("requires a completed, paid session for this store", async () => {
    expect(await paidSessionId()).toBeNull();
    expect(await paidSessionId("unexpected")).toBeNull();
    expect(retrieve).not.toHaveBeenCalled();
    const session = {
      id, mode: "payment", status: "complete",
      payment_status: "paid", metadata: { store: "lace" },
    };
    retrieve.mockResolvedValueOnce({ ...session, payment_status: "unpaid" });
    expect(await paidSessionId(id)).toBeNull();
    retrieve.mockResolvedValueOnce({ ...session, metadata: {} });
    expect(await paidSessionId(id)).toBeNull();
    retrieve.mockRejectedValueOnce(new Error("offline"));
    expect(await paidSessionId(id)).toBeNull();
    retrieve.mockResolvedValueOnce(session);
    expect(await paidSessionId(id)).toBe(id);
  });

  it("only clears the matching unmodified cart once", () => {
    const data = new Map<string, string>();
    vi.stubGlobal("sessionStorage", {
      setItem: data.set.bind(data), getItem: data.get.bind(data), removeItem: data.delete.bind(data),
    });
    expect(consumeCheckout(id, cart)).toBe(false);
    rememberCheckout(id, cart);
    expect(consumeCheckout("cs_test_other", cart)).toBe(false);
    expect(consumeCheckout(id, { ...cart, giftMessage: "New gift" })).toBe(false);
    rememberCheckout(id, cart);
    expect(consumeCheckout(id, { ...cart, items: [{ ...item, quantity: 1 }] })).toBe(false);
    rememberCheckout(id, cart);
    expect(consumeCheckout(id, cart)).toBe(true);
    expect(consumeCheckout(id, cart)).toBe(false);
  });
});
