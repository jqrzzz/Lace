import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Heart,
  MapPin,
  Package,
  Receipt,
  ScrollText,
  Truck,
  User,
} from "lucide-react";
import { getOrderFull, isLiveData } from "@/lib/lace/queries";
import { orderQueue, orderHref, type OrderParams } from "@/lib/lace/order-queue";
import { formatAddress, missingPackingInfo, trackingUrl } from "@/lib/lace/order-fulfillment";
import { samplePackingDetails } from "@/lib/lace/order-sample";
import PackingSlip from "./PackingSlip";
import PrintButton from "./PrintButton";
import { listAuditForEntity } from "@/lib/agent/store";
import { formatCentsExact, timeAgo } from "@/lib/format";
import AddressCorrection from "./AddressCorrection";
import OrderActions from "./OrderActions";
import StatusBadge from "@/components/ui/StatusBadge";

export const dynamic = "force-dynamic";

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-US", {
      timeZone: "UTC",
      timeZoneName: "short",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

interface PageProps {
  params: Promise<{ orderNumber: string }>;
  searchParams: Promise<OrderParams>;
}

export default async function OrderDetailPage({ params, searchParams }: PageProps) {
  const { orderNumber } = await params;
  const back = orderHref(orderQueue(await searchParams));
  const source = await getOrderFull(orderNumber);
  if (!source) notFound();

  const live = isLiveData();
  const order = live ? source : samplePackingDetails(source);
  const missing = missingPackingInfo(order);
  const canPrint = !order.inventory_hold && ["paid", "processing", "shipped", "delivered"].includes(order.status) && !missing.length;
  const tracking = live ? trackingUrl(order.carrier, order.tracking_number) : null;
  const audit = await listAuditForEntity("order", order.id);
  const address = formatAddress(order.shipping_address);
  const totalGifted = order.gifts.reduce((s, g) => s + g.quantity, 0);

  return (
    <div className="mx-auto max-w-6xl [overflow-wrap:anywhere]">
      {canPrint && <PackingSlip order={order} demo={!live} />}
      {order.status === "refunded" && (
        <p className="mb-4 bg-burgundy/5 p-4 text-sm rounded-xl">
          Review any returns and matched gifts. Refunds leave physical stock and giving records unchanged.{" "}
          <Link href="/admin/inventory" className="underline text-burgundy">Review stock</Link>
        </p>
      )}
      {order.inventory_hold && ["paid", "processing"].includes(order.status) && (
        <div className="mb-5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 p-4 text-sm">
          <strong>Stock hold.</strong> Resolve the missing units before packing or adding tracking.{" "}
          <Link href="/admin/inventory#holds" className="underline">Review inventory</Link>
        </div>
      )}
      <div className="mb-6">
        <Link
          href={back}
          className="inline-flex items-center gap-1.5 text-xs text-warm-gray hover:text-charcoal mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {back === "/admin/orders" ? "All orders" : "Back to results"}
        </Link>
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="font-heading text-4xl text-charcoal mb-1">
              {order.order_number}
            </h1>
            <p className="text-sm text-warm-gray">
              Placed {formatDateTime(order.created_at)}
            </p>
          </div>
          <div className="flex items-center flex-wrap gap-3">
            {!live && <span className="text-xs text-gold-dark">Sample · Read only</span>}
            <StatusBadge kind="order" status={order.status} />
            <span className="font-heading text-2xl text-charcoal tabular-nums">
              {formatCentsExact(order.total_cents)}
            </span>
          </div>
        </div>
      </div>

      {order.is_gift && (
        <section className="mb-4 flex items-start gap-3 bg-blush/30 border border-burgundy/20 rounded-2xl p-5 text-charcoal">
          <Receipt size={18} className="shrink-0 text-burgundy mt-0.5" />
          <div>
            <h2 className="font-body font-medium text-sm text-burgundy">Gift order · Leave prices out of the package</h2>
            {order.gift_note ? (
              <>
                <p className="text-xs text-warm-gray mt-1">Handwrite this note and include it with the order.</p>
                <p className="mt-3 font-heading text-xl italic whitespace-pre-line">“{order.gift_note}”</p>
              </>
            ) : <p className="text-xs mt-1">No gift message requested.</p>}
          </div>
        </section>
      )}

      {/* Two-column body */}
      <div className="grid lg:grid-cols-3 gap-4 items-start">
        {/* Left: items + totals */}
        <div className="contents lg:block lg:col-span-2 lg:space-y-4 min-w-0">
          <div className="bg-white rounded-2xl border border-border-light overflow-hidden">
            <div className="px-5 py-4 border-b border-border-light flex items-center gap-2">
              <Package className="w-4 h-4 text-gold" />
              <h2 className="font-body font-medium text-charcoal text-xs uppercase tracking-wider">
                Items
              </h2>
              <span className="ml-auto text-sm text-warm-gray">
                {order.items.reduce((total, item) => total + item.quantity, 0)} total
              </span>
            </div>
            {order.items.length === 0 ? (
              <p className="px-5 py-8 text-sm text-warm-gray text-center">
                No line items recorded for this order.
              </p>
            ) : (
              <table className="w-full text-sm">
                <tbody>
                  {order.items.map((item) => (
                    <tr
                      key={item.id}
                      className="border-t border-border-light/60 first:border-t-0"
                    >
                      <td className="px-5 py-3">
                        <div className="text-charcoal font-medium">
                          {item.name}
                        </div>
                        <div className="text-xs text-warm-gray">
                          {item.variant_name && `${item.variant_name} · `}
                          {item.sku ?? "—"}
                        </div>
                      </td>
                      <td className="px-1 py-3 text-right text-warm-gray whitespace-nowrap">
                        {formatCentsExact(item.unit_price_cents)} × {item.quantity}
                      </td>
                      <td className="px-4 py-3 text-right text-charcoal font-medium whitespace-nowrap">
                        {formatCentsExact(item.line_total_cents)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <div className="border-t border-border-light px-5 py-4 space-y-1.5 text-sm">
              <Row label="Subtotal" value={formatCentsExact(order.subtotal_cents)} />
              <Row label="Shipping" value={formatCentsExact(order.shipping_cents)} />
              {order.tax_cents > 0 && (
                <Row label="Tax" value={formatCentsExact(order.tax_cents)} />
              )}
              {order.discount_cents > 0 && (
                <Row
                  label="Discount"
                  value={`−${formatCentsExact(order.discount_cents)}`}
                />
              )}
              <div className="pt-2 mt-2 border-t border-border-light">
                <Row
                  label={<span className="text-charcoal font-medium">Total</span>}
                  value={
                    <span className="text-charcoal font-medium">
                      {formatCentsExact(order.total_cents)}
                    </span>
                  }
                />
              </div>
            </div>
          </div>

          {/* Mission gifts */}
          <div className="max-lg:order-last bg-white rounded-2xl border border-border-light overflow-hidden">
            <div className="px-5 py-4 border-b border-border-light flex flex-wrap items-center gap-2">
              <Heart className="w-4 h-4 text-burgundy fill-burgundy/30" />
              <h2 className="font-body font-medium text-charcoal text-xs uppercase tracking-wider">
                Mission gifts
              </h2>
              <Link href="/admin/mission" className="ml-auto text-xs text-burgundy hover:underline">
                {totalGifted ? `${totalGifted} veil${totalGifted === 1 ? "" : "s"} committed` : "View mission"} →
              </Link>
            </div>
            {order.gifts.length === 0 ? (
              <p className="px-5 py-8 text-sm text-warm-gray text-center">
                {live ? "No matching gifts recorded." : "This example has no linked mission gifts."}
              </p>
            ) : (
              <ul className="divide-y divide-border-light/60">
                {order.gifts.map((g) => (
                  <li key={g.id} className="px-5 py-3 flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-burgundy/60" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-charcoal">
                        {g.recipient_community
                          ? `${g.recipient_community} · ${g.recipient_city}, ${g.recipient_country}`
                          : "Awaiting recipient assignment"}
                      </p>
                      <p className="text-[11px] text-warm-gray capitalize">
                        {g.status}
                        {g.delivered_at &&
                          ` · delivered ${timeAgo(g.delivered_at)}`}
                        {g.shipped_at &&
                          !g.delivered_at &&
                          ` · shipped ${timeAgo(g.shipped_at)}`}
                      </p>
                    </div>
                    <span className="text-sm text-warm-gray">
                      ×{g.quantity}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Audit timeline */}
          <div className="max-lg:order-last bg-white rounded-2xl border border-border-light overflow-hidden">
            <div className="px-5 py-4 border-b border-border-light flex items-center gap-2">
              <ScrollText className="w-4 h-4 text-warm-gray" />
              <h2 className="font-body font-medium text-charcoal text-xs uppercase tracking-wider">
                Timeline
              </h2>
            </div>
            <ol className="divide-y divide-border-light/60">
              {audit.map((e) => (
                <li key={e.id} className="px-5 py-3 text-sm">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-charcoal capitalize">{e.action.replace(/^order\./, "").replaceAll("_", " ")}</span>
                    <span className="text-xs text-warm-gray whitespace-nowrap">
                      {timeAgo(e.created_at)}
                    </span>
                  </div>
                  <p className="text-xs text-warm-gray mt-0.5">
                    {e.actor_label}
                  </p>
                </li>
              ))}
              {!audit.some((event) => event.action === "order.created") && (
                <li className="px-5 py-3 text-sm text-charcoal">
                  Order placed
                  <p className="text-xs text-warm-gray mt-0.5">{formatDateTime(order.created_at)}</p>
                </li>
              )}
            </ol>
          </div>
        </div>

        <aside className="space-y-4 min-w-0">
          <section className="bg-paper rounded-2xl border border-border-light p-5 text-sm">
            <h2 className="flex items-center gap-2 mb-3 font-body text-xs font-medium text-charcoal uppercase tracking-wider">
              <MapPin className="w-4 h-4 text-gold" /> Ship to
            </h2>
            <p className="text-charcoal whitespace-pre-line leading-relaxed">
              {address || "No shipping address on file."}
            </p>
            {live && ["paid", "processing"].includes(order.status) && (
              <AddressCorrection orderNumber={order.order_number} address={order.shipping_address} />
            )}
            {missing.length > 0 && (
              <p className="text-xs text-amber-800 bg-amber-50 mt-3 rounded-lg p-3">
                Verify the missing {missing.join(", ")} before shipping. Packing slip unavailable.
              </p>
            )}
            {(order.shipped_at || order.delivered_at || order.tracking_number || order.carrier) && (
              <div className="mt-4 pt-4 border-t border-border-light space-y-2 text-xs text-warm-gray">
                <div className="flex gap-2 items-center text-charcoal font-medium">
                  <Truck size={16} /> {order.carrier?.toUpperCase() || "Shipment"}
                </div>
                {order.tracking_number && (
                  tracking ? (
                    <a href={tracking} target="_blank" rel="noreferrer" className="block text-burgundy underline underline-offset-4">
                      Track {order.tracking_number}
                    </a>
                  ) : <p>Tracking {order.tracking_number}</p>
                )}
                {order.shipped_at && <p>Shipped {formatDateTime(order.shipped_at)}</p>}
                {order.delivered_at && <p>Delivered {formatDateTime(order.delivered_at)}</p>}
              </div>
            )}
            {canPrint && <div className="mt-4"><PrintButton /></div>}
          </section>
          {live ? (
            <OrderActions
              incomplete={missing.length > 0}
              inventoryHold={order.inventory_hold}
              orderNumber={order.order_number}
              status={order.status}
              totalCents={order.total_cents}
              trackingNumber={order.tracking_number}
              carrier={order.carrier}
              stripeReady={Boolean(process.env.STRIPE_SECRET_KEY?.trim())}
            />
          ) : (
            <p className="rounded-2xl p-4 text-sm text-warm-gray border border-border">
              This sample is read only. Shipping, tracking updates and refunds are disabled.
            </p>
          )}

          <div className="bg-white rounded-2xl border border-border-light p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-gold" />
                <h2 className="font-body font-medium text-charcoal text-xs uppercase tracking-wider">
                  Customer
                </h2>
              </div>
              {order.customer.id && (
                <Link
                  href={`/admin/customers/${encodeURIComponent(order.customer.id)}`}
                  className="text-[11px] text-burgundy hover:underline"
                >
                  View profile →
                </Link>
              )}
            </div>
            <p className="text-charcoal font-medium">
              {order.customer.name || "—"}
            </p>
            {live ? (
              <a href={`mailto:${order.customer.email}`} className="text-sm text-burgundy hover:underline break-all">
                {order.customer.email}
              </a>
            ) : <p className="text-sm text-warm-gray">{order.customer.email}</p>}
            <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-border-light text-xs">
              <div>
                <p className="text-warm-gray uppercase tracking-wide">
                  Lifetime orders
                </p>
                <p className="text-charcoal text-lg font-heading">
                  {order.customer.total_orders}
                </p>
              </div>
              <div>
                <p className="text-warm-gray uppercase tracking-wide">
                  Lifetime spend
                </p>
                <p className="text-charcoal text-lg font-heading">
                  {formatCentsExact(order.customer.total_spent_cents)}
                </p>
              </div>
            </div>
            {order.customer.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-4 pt-4 border-t border-border-light">
                {order.customer.tags.map((t) => (
                  <span
                    key={t}
                    className="text-[10px] uppercase tracking-wide bg-cream text-warm-gray border border-border-light px-2 py-1 rounded-full"
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}
          </div>

          {order.internal_notes && (
            <section className="bg-paper rounded-2xl border border-border-light p-5">
              <h2 className="text-xs uppercase tracking-wide text-warm-gray mb-2">Internal notes</h2>
              <p className="text-sm text-charcoal whitespace-pre-line">{order.internal_notes}</p>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between">
      <span className="text-warm-gray">{label}</span>
      <span className="text-charcoal tabular-nums">{value}</span>
    </div>
  );
}
