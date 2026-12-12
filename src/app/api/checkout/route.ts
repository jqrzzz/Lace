import { colorName, productName } from "@/lib/catalog-i18n";
import { localize } from "@/lib/i18n";
import { deliveryCents } from "@/lib/lace/delivery";
import { NextRequest, NextResponse } from "next/server";
import { getCheckoutCatalog } from "@/lib/lace/queries";
import { MAX_UNITS_PER_COLOR } from "@/lib/storefront-catalog";
import { getStripe, sanitizeGiftMessage } from "./stripe";

interface CartItem {
  productId: string;
  color: string;
  quantity: number;
}

const MAX_LINES = 20;
const unavailable = () =>
  NextResponse.json(
    { error: "Checkout is temporarily unavailable. Please try again later." },
    { status: 503 },
  );

export async function POST(req: NextRequest) {
  if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET) {
    return unavailable();
  }

  try {
    const stripe = getStripe();
    const { items, email, isGift, giftMessage, locale } = (await req.json()) as {
      items: CartItem[];
      email?: string;
      isGift?: boolean;
      giftMessage?: string;
      locale?: unknown;
    };
    const lang = locale === "es" ? "es" : "en";
    const gift = isGift === true;
    const giftNote = gift ? sanitizeGiftMessage(giftMessage) : "";

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    }
    if (items.length > MAX_LINES) {
      return NextResponse.json(
        { error: "That's too many items for one cart." },
        { status: 400 },
      );
    }

    for (const item of items) {
      if (
        !item ||
        typeof item.productId !== "string" ||
        typeof item.color !== "string" ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > MAX_UNITS_PER_COLOR
      ) {
        return NextResponse.json(
          { error: "Check each color and choose a quantity between 1 and 20." },
          { status: 400 },
        );
      }
    }

    const catalog = await getCheckoutCatalog(items.map((item) => item.productId));
    if (!catalog) return unavailable();

    const resolved = [];
    const seen = new Set<string>();
    for (const item of items) {
      const product = catalog.find((p) => p.slug === item.productId);
      const variant = product?.product_variants?.find(
        (v) => v.variant_name === item.color,
      );
      // Pre-order colors also carry their own available quantity in the
      // catalog. Repeated lines must not bypass a per-color limit.
      if (
        !product ||
        !variant ||
        !variant.sku?.trim() ||
        !Number.isInteger(variant.stock) ||
        variant.stock < item.quantity ||
        seen.has(variant.sku)
      ) {
        return NextResponse.json(
          { error: "A color or quantity in your bag is unavailable. Please review your bag." },
          { status: 409 },
        );
      }
      seen.add(variant.sku);
      // The storefront shows one price per product. Don't silently charge
      // a different variant price if an override was set in the database.
      if (variant.price_cents != null && variant.price_cents !== product.price_cents) {
        return unavailable();
      }
      resolved.push({
        productId: product.slug,
        sku: variant.sku,
        name: product.name,
        color: variant.variant_name,
        quantity: item.quantity,
        unit_amount_cents: product.price_cents,
      });
    }

    const origin = new URL(process.env.NEXT_PUBLIC_SITE_URL || req.nextUrl.origin).origin;
    const subtotalCents = resolved.reduce(
      (s, r) => s + r.unit_amount_cents * r.quantity,
      0,
    );

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      locale: lang,
      payment_intent_data: { metadata: { store: "lace" } },
      customer_email: email || undefined,
      line_items: resolved.map((r) => ({
        price_data: {
          currency: "usd",
          product_data: {
            name: productName(r.name, lang),
            description: `Color: ${colorName(r.color, lang)} · ${lang === "es" ? "Talla única" : "One Size"}`,
            metadata: {
              product_id: r.productId,
              ...(lang === "es" ? { canonical_name: r.name } : {}),
              sku: r.sku,
              color: r.color,
            },
          },
          unit_amount: r.unit_amount_cents,
        },
        quantity: r.quantity,
      })),
      shipping_address_collection: { allowed_countries: ["US"] },
      shipping_options: [
        {
          shipping_rate_data: {
            type: "fixed_amount",
            fixed_amount: {
              amount: deliveryCents(subtotalCents),
              currency: "usd",
            },
            display_name:
              deliveryCents(subtotalCents)
                ? lang === "es" ? "Envío estándar" : "Standard Shipping"
                : lang === "es" ? "Envío gratis" : "Free Shipping",
            delivery_estimate: {
              minimum: { unit: "business_day", value: 5 },
              maximum: { unit: "business_day", value: 7 },
            },
          },
        },
      ],
      metadata: {
        store: "lace",
        total_veils: resolved.reduce((s, r) => s + r.quantity, 0).toString(),
        gifted_veils: resolved.reduce((s, r) => s + r.quantity, 0).toString(),
        is_gift: gift ? "true" : "false",
        ...(giftNote ? { gift_message: giftNote } : {}),
      },
      success_url: `${origin}${localize("/order/success", lang)}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: origin + localize("/cart", lang),
    });

    return NextResponse.json({ url: session.url, sessionId: session.id });
  } catch (error) {
    console.error("Stripe checkout error:", error);
    return NextResponse.json(
      { error: "Failed to create checkout session" },
      { status: 500 },
    );
  }
}
