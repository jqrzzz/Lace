import type { CartItem } from "./cart";

const KEY = "lace-checkout";

type CartSnapshot = {
  items: CartItem[];
  isGift: boolean;
  giftMessage: string;
};

function snapshot({ items, isGift, giftMessage }: CartSnapshot) {
  return JSON.stringify([
    items.map(({ productId, color, quantity, price }) => [productId, color, quantity, price]),
    isGift,
    giftMessage,
  ]);
}

// Keep this marker in the tab that opened Stripe. A shared success URL or a
// page reload must never wipe a different bag. This is not proof of payment.
export function rememberCheckout(sessionId: string, cart: CartSnapshot) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ sessionId, snapshot: snapshot(cart) }));
  } catch {
    // Storage is optional. Keep the bag intact if it isn't available.
  }
}

export function consumeCheckout(sessionId: string, cart: CartSnapshot): boolean {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    if (!sessionId || saved?.sessionId !== sessionId) return false;
    sessionStorage.removeItem(KEY);
    return saved.snapshot === snapshot(cart);
  } catch {
    return false;
  }
}
