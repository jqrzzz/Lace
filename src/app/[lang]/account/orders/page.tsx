"use client";

import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import { productName, colorName } from "@/lib/catalog-i18n";
import type { Locale } from "@/lib/i18n";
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

const spanishStatus: Record<string, string> = {
  pending: "Pendiente",
  paid: "Pagado",
  processing: "En preparación",
  shipped: "Enviado",
  delivered: "Entregado",
  cancelled: "Cancelado",
  refunded: "Reembolsado",
  failed: "Pago fallido",
};

function formatDate(iso: string, lang: Locale): string {
  try {
    return new Date(iso).toLocaleDateString(lang === "es" ? "es-MX" : "en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return iso;
  }
}

export default function OrderHistoryPage() {
  const lang = useLocale();
  const es = lang === "es";
  const { user, loading: authLoading, configured } = useAuth();
  const [orders, setOrders] = useState<AccountOrder[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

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
          setLoadFailed(true);
          setOrders([]);
        } else {
          setLoadFailed(false);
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
      <h2 className="mb-6 font-heading text-4xl">{es ? "Historial de pedidos" : "Order History"}</h2>
      {loading ? (
        <p role="status" className="text-warm-gray">
          {es ? "Cargando tus pedidos…" : "Loading your orders…"}
        </p>
      ) : loadFailed ? (
        <p role="alert" className="text-burgundy">
          {es
            ? "No pudimos cargar tus pedidos. Vuelve a intentarlo."
            : "Couldn't load your orders. Please try again."}
        </p>
      ) : list.length === 0 ? (
        <div className="border-t border-border pt-8">
          <h3 className="font-heading text-2xl">{es ? "Aún no tienes pedidos" : "No Orders Yet"}</h3>
          <p className="mt-2 mb-6 leading-relaxed text-warm-gray">
            {es
              ? "Aquí verás tus pedidos, su estado y la cantidad de velos que apartamos para donar."
              : "Your purchases will appear here with their status and gift count."}
          </p>
          <Link href="/shop" className="studio-button">{es ? "Ver velos" : "Shop Veils"}</Link>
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
                  {es ? "Pedido" : "Order"} {order.order_number ?? order.id.slice(0, 8)}
                </h3>
                <time dateTime={order.created_at} className="mt-1 block text-warm-gray">
                  {formatDate(order.created_at, lang)}
                </time>
                <p className="mt-2 text-burgundy first-letter:uppercase">
                  <span className="sr-only">{es ? "Estado del pedido " : "Order status "}</span>
                  {es ? spanishStatus[order.status] ?? "Por confirmar" : order.status.replaceAll("_", " ")}
                </p>
              </div>
              <div className="sm:col-span-2">
                <ul className="space-y-3 text-warm-gray">
                  {order.order_items.map((item) => (
                    <li key={item.id} className="flex justify-between gap-4">
                      <span className="wrap-anywhere">
                        {productName(item.name, lang)}
                        {item.variant_name ? ` (${colorName(item.variant_name, lang)})` : ""} × {item.quantity}
                      </span>
                      <span className="tabular-nums whitespace-nowrap">
                        {formatCentsExact(item.line_total_cents)}{es && " USD"}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 border-t border-border pt-4">
                  <p className="text-burgundy">
                    {es
                      ? `${giftedVeils} ${giftedVeils === 1 ? "velo apartado" : "velos apartados"} para donar`
                      : `${giftedVeils} veil${giftedVeils === 1 ? "" : "s"} gifted`}
                  </p>
                  <p className="font-medium tabular-nums">
                    Total {formatCentsExact(order.total_cents)}{es && " USD"}
                  </p>
                </div>
              </div>
            </article>
          );
        })
      )}
    </section>
  );
}
