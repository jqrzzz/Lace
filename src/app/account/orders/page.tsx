"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { getLacePublicDb } from "@/lib/db";
import { formatCentsExact } from "@/lib/format";

interface AccountOrderItem {
  id: string;
  name: string;
  variant_name: string | null;
  quantity: number;
  line_total_cents: number;
}

interface AccountOrderGift {
  id: string;
  quantity: number;
}

interface AccountOrder {
  id: string;
  order_number: string | null;
  status: string;
  total_cents: number;
  created_at: string;
  order_items: AccountOrderItem[];
  mission_gifts: AccountOrderGift[];
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return iso;
  }
}

export default function OrderHistoryPage() {
  const { user, loading: authLoading, configured } = useAuth();
  const [orders, setOrders] = useState<AccountOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading || !user) return;
    const db = getLacePublicDb();
    if (!db) return;
    let cancelled = false;
    db.from("orders")
      .select(
        "id, order_number, status, total_cents, created_at, " +
          "order_items(id, name, variant_name, quantity, line_total_cents), " +
          "mission_gifts(id, quantity)",
      )
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          console.error("[account/orders] load failed:", error);
          setError("Couldn't load your orders. Please try again.");
          setOrders([]);
        } else {
          setError(null);
          setOrders((data ?? []) as unknown as AccountOrder[]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [user, authLoading]);

  const waitingForDb = configured && !!user && orders === null;
  const loading = authLoading || waitingForDb;
  const list = !user ? [] : (orders ?? []);

  return (
    <section>
      <h2 className="mb-6 font-heading text-4xl">Order History</h2>
      {loading ? (
        <p role="status" className="text-warm-gray">Loading your orders…</p>
      ) : error ? (
        <p role="alert" className="text-burgundy">{error}</p>
      ) : list.length === 0 ? (
        <div className="border-t border-border pt-8">
          <h3 className="font-heading text-2xl">No Orders Yet</h3>
          <p className="mt-2 mb-6 leading-relaxed text-warm-gray">
            Your purchases will appear here with their status and gift count.
          </p>
          <Link href="/shop" className="studio-button">Shop Veils</Link>
        </div>
      ) : (
        list.map((order) => {
          const giftedVeils = order.mission_gifts.reduce((sum, gift) => sum + gift.quantity, 0);
          return (
            <article
              key={order.id}
              className="grid gap-5 border-t border-border py-8 text-sm sm:grid-cols-3"
            >
              <div>
                <h3 className="font-heading text-2xl wrap-anywhere">
                  Order {order.order_number ?? order.id.slice(0, 8)}
                </h3>
                <time dateTime={order.created_at} className="mt-1 block text-warm-gray">
                  {formatDate(order.created_at)}
                </time>
                <p className="mt-2 text-burgundy capitalize">
                  <span className="sr-only">Order status </span>
                  {order.status.replaceAll("_", " ")}
                </p>
              </div>
              <div className="sm:col-span-2">
                <ul className="space-y-3 text-warm-gray">
                  {order.order_items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-4">
                      <span className="wrap-anywhere">
                        {item.name}
                        {item.variant_name ? ` (${item.variant_name})` : ""} × {item.quantity}
                      </span>
                      <span className="tabular-nums">{formatCentsExact(item.line_total_cents)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 border-t border-border pt-4">
                  <p className="text-burgundy">
                    {giftedVeils} veil{giftedVeils === 1 ? "" : "s"} gifted
                  </p>
                  <p className="font-medium tabular-nums">Total {formatCentsExact(order.total_cents)}</p>
                </div>
              </div>
            </article>
          );
        })
      )}
    </section>
  );
}
