"use client";

import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import { productName, colorName } from "@/lib/catalog-i18n";
import type { Locale } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { getAuthClient } from "@/lib/db";
import GivingProgress, { type AccountGift } from "./GivingProgress";
import { formatCentsExact } from "@/lib/format";

interface AccountOrderItem {
  id: string;
  name: string;
  variant_name: string | null;
  quantity: number;
  line_total_cents: number;
}

interface AccountOrder {
  id: string;
  order_number: string | null;
  status: string;
  total_cents: number;
  created_at: string;
  order_items: AccountOrderItem[];
  mission_gifts: AccountGift[];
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
  const [history, setHistory] = useState<{ owner: string; orders: AccountOrder[] | null } | null>(null);
  const owner = user ? user.id + "/" + user.email : null;

  useEffect(() => {
    if (authLoading || !owner) return;
    const db = getAuthClient();
    if (!db) return;
    const controller = new AbortController();
    let loading = false;
    // Reuse the signed-in cookie client. The function selects this buyer’s
    // own rows and only the gift quantities, stages and delivery dates.
    const refresh = async () => {
      if (loading || document.hidden) return;
      loading = true;
      try {
        const { data, error } = await db.schema("lace").rpc("my_order_history").abortSignal(controller.signal);
        if (!controller.signal.aborted) {
          setHistory({ owner, orders: !error && Array.isArray(data) ? data as AccountOrder[] : null });
        }
      } catch {
        if (!controller.signal.aborted) setHistory({ owner, orders: null });
      } finally {
        loading = false;
      }
    };
    void refresh();
    const timer = window.setInterval(refresh, 90_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [owner, authLoading]);

  const current = owner && history?.owner === owner ? history : null;
  const loading = authLoading || (configured && !!owner && !current);
  const loadFailed = current?.orders === null;
  const list = current?.orders ?? [];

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
                      ? `${giftedVeils} ${giftedVeils === 1 ? "velo para donar" : "velos para donar"}`
                      : `${giftedVeils} matching gift${giftedVeils === 1 ? "" : "s"}`}
                  </p>
                  <p className="font-medium tabular-nums">
                    Total {formatCentsExact(order.total_cents)}{es && " USD"}
                  </p>
                </div>
                <GivingProgress gifts={order.mission_gifts} lang={lang} />
              </div>
            </article>
          );
        })
      )}
    </section>
  );
}
