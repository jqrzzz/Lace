import { describe, expect, it, vi } from "vitest";
import type Stripe from "stripe";
import type { LaceServiceClient } from "@/lib/db";
import { handleCheckoutCompleted, isPaidLaceCheckout } from "./checkout";

function buildSession(overrides: Partial<Stripe.Checkout.Session> = {}) {
  return {
    id: "cs_test_123",
    status: "complete",
    mode: "payment",
    payment_status: "paid",
    customer_email: "Maria@example.com",
    customer_details: { email: "maria@example.com", name: "Maria López" },
    customer: "cus_test_456",
    amount_subtotal: 15000,
    amount_total: 15799,
    currency: "usd",
    payment_intent: "pi_test_789",
    metadata: { store: "lace", total_veils: "3", is_gift: "true", gift_message: "For my sister" },
    total_details: { amount_discount: 0, amount_shipping: 599, amount_tax: 200 },
    ...overrides,
  } as Stripe.Checkout.Session;
}

function buildLineItems() {
  return [
    {
      id: "li_1",
      quantity: 2,
      price: {
        unit_amount: 4900,
        product: {
          name: "Grace Veil",
          metadata: { product_id: "grace-veil", sku: "LL-GRACE-IVO", color: "Ivory" },
        },
      },
    },
    {
      id: "li_2",
      quantity: 1,
      price: {
        unit_amount: 5200,
        product: { name: "Rosa Veil", metadata: { product_id: "rosa-veil", color: "Blush" } },
      },
    },
  ] as unknown as Stripe.LineItem[];
}

const result = { order_id: "1234", duplicate: false, inventory_issues: [] };
function mockDb() {
  const rpc = vi.fn().mockResolvedValue({ data: result, error: null });
  return { db: { rpc } as unknown as LaceServiceClient, rpc };
}

describe("paid checkout snapshots", () => {
  it.each(["current", "legacy"])("persists %s shipping details, gift and full basket in one call", async (version) => {
    const { db, rpc } = mockDb();
    const shipping = {
      name: "Recipient",
      address: {
        line1: "123 Example Lane", line2: null, city: "Austin",
        state: "TX", postal_code: "78701", country: "US",
      },
    };
    const session = buildSession();
    if (version === "current") {
      session.collected_information = {
        business_name: null, individual_name: null, shipping_details: shipping,
      };
    } else {
      Object.assign(session, { shipping_details: shipping });
    }

    expect(await handleCheckoutCompleted(session, buildLineItems(), db)).toEqual(result);
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("ingest_paid_checkout", {
      p_session: {
        id: "cs_test_123", payment_status: "paid", stripe_customer_id: "cus_test_456",
        payment_intent: "pi_test_789", currency: "USD", subtotal_cents: 15000,
        total_cents: 15799, shipping_cents: 599, tax_cents: 200, discount_cents: 0,
        customer_email: "maria@example.com", customer_name: "Maria López",
        first_name: "Maria", last_name: "López", metadata: session.metadata,
        shipping_address: {
          name: "Recipient", line1: "123 Example Lane", line2: null, city: "Austin",
          state: "TX", zip: "78701", country: "US",
        },
      },
      p_items: [
        {
          id: "li_1", name: "Grace Veil", sku: "LL-GRACE-IVO", variant_name: "Ivory",
          quantity: 2, unit_price_cents: 4900,
          metadata: { product_id: "grace-veil", sku: "LL-GRACE-IVO", color: "Ivory" },
        },
        {
          id: "li_2", name: "Rosa Veil", sku: null, variant_name: "Blush",
          quantity: 1, unit_price_cents: 5200,
          metadata: { product_id: "rosa-veil", color: "Blush" },
        },
      ],
    });
  });

  it("keeps the original catalog name for orders placed in Spanish", async () => {
    const { db, rpc } = mockDb();
    const items = buildLineItems();
    const product = items[0].price!.product as Stripe.Product;
    product.name = "Velo Grace";
    product.metadata.canonical_name = "Grace Veil";
    await handleCheckoutCompleted(buildSession(), items, db);
    expect(rpc.mock.calls[0][1].p_items[0]).toMatchObject({
      name: "Grace Veil", variant_name: "Ivory", sku: "LL-GRACE-IVO",
    });
  });

  it("does not guess a SKU or address when Stripe cannot expand the product", async () => {
    const { db, rpc } = mockDb();
    const items = buildLineItems();
    items[0].price!.product = "prod_missing";
    items[0].description = "Legacy veil";
    const session = buildSession({ customer: null, customer_details: null, customer_email: null });
    await handleCheckoutCompleted(session, items, db);
    expect(rpc.mock.calls[0][1]).toMatchObject({
      p_session: { shipping_address: null, customer_email: "", first_name: null },
      p_items: [{ sku: null, name: "Legacy veil" }, { sku: null }],
    });
  });

  it("recognizes paired legacy mission totals only without an explicit store", () => {
    const legacy = { total_veils: "4", gifted_veils: "4" };
    expect(isPaidLaceCheckout(buildSession({ metadata: legacy }))).toBe(true);
    expect(isPaidLaceCheckout(buildSession({ metadata: { ...legacy, store: "elsewhere" } }))).toBe(false);
    expect(isPaidLaceCheckout(buildSession({ metadata: null }))).toBe(false);
    expect(isPaidLaceCheckout(buildSession({ mode: "subscription" }))).toBe(false);
  });

  it("will not write partial or unpaid orders", async () => {
    const { db, rpc } = mockDb();
    await expect(handleCheckoutCompleted(buildSession(), [], db)).rejects.toThrow("Incomplete");
    await expect(handleCheckoutCompleted(buildSession(), buildLineItems().slice(1), db)).rejects.toThrow("Incomplete");
    await expect(handleCheckoutCompleted(buildSession({ payment_status: "unpaid" }), buildLineItems(), db))
      .rejects.toThrow("paid");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("asks for retry if the RPC errors or returns an incomplete response", async () => {
    const { db, rpc } = mockDb();
    rpc.mockResolvedValueOnce({ data: null, error: { code: "PGRST202" } })
      .mockResolvedValueOnce({ data: {}, error: null });
    await expect(handleCheckoutCompleted(buildSession(), buildLineItems(), db)).rejects.toThrow("PGRST202");
    await expect(handleCheckoutCompleted(buildSession(), buildLineItems(), db)).rejects.toThrow("invalid response");
  });
});
