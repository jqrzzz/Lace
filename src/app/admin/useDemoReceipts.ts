"use client";

import { useMemo, useSyncExternalStore } from "react";
import { getDemoSnapshot, readPurchasingDemo } from "@/lib/lace/purchasing-demo";

function subscribe(sync: () => void) {
  window.addEventListener("lace:purchasing-demo", sync);
  window.addEventListener("storage", sync);
  return () => {
    window.removeEventListener("lace:purchasing-demo", sync);
    window.removeEventListener("storage", sync);
  };
}
const empty = () => null;
export function usePurchaseSnapshot(demo: boolean) {
  return useSyncExternalStore(subscribe, demo ? getDemoSnapshot : empty, empty);
}

export function useDemoReceipts(demo: boolean) {
  const raw = usePurchaseSnapshot(demo);
  return useMemo(() => raw ? readPurchasingDemo([], raw).orders
    .filter(o => o.status === "received" && o.received_at)
    .sort((a, b) => Date.parse(a.received_at!) - Date.parse(b.received_at!)) : [], [raw]);
}

// Sample deliveries only add units. Every screen starts from the original
// catalog count, so navigating or refreshing never applies a receipt twice.
export function useReceivedUnits(demo: boolean) {
  const orders = useDemoReceipts(demo);
  return useMemo(() => {
    const units = new Map<string, number>();
    for (const order of orders) {
      for (const { sku, quantity } of order.purchase_order_items) {
        units.set(sku, (units.get(sku) ?? 0) + quantity);
      }
    }
    return (sku: string) => units.get(sku) ?? 0;
  }, [orders]);
}
