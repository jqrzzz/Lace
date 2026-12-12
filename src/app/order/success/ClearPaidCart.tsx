"use client";

import { useEffect } from "react";
import { useCart } from "@/lib/cart";
import { consumeCheckout } from "@/lib/checkout-cart";

export default function ClearPaidCart({ sessionId }: { sessionId: string }) {
  useEffect(() => {
    const cart = useCart.getState();
    if (consumeCheckout(sessionId, cart)) cart.clearCart();
  }, [sessionId]);

  return null;
}
