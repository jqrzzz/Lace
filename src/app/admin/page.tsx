import Link from "next/link";
import { ArrowRight, ArrowUpRight, Heart, Inbox, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { isLaceDbConfigured } from "@/lib/db";
import { formatCentsExact } from "@/lib/format";
import { readCatalog } from "@/lib/lace/catalog-data";
import { getMissionTotals } from "@/lib/lace/mission-data";
import { loadOrderQueue, orderQueue } from "@/lib/lace/order-queue";
import { getSalesReport, getWorkCounts } from "@/lib/lace/overview";
import { dayLabel } from "@/lib/lace/sales-report";
import { StockAlerts, StockTile } from "./StockAlerts";
import OperationsLinks from "./OperationsLinks";
import SalesReport from "./SalesReport";
import StartHereCard from "./StartHereCard";
import styles from "./Overview.module.css";

export const dynamic = "force-dynamic";

const toShip = "/admin/orders?status=to-ship";

function Unavailable({ label }: { label: string }) {
  return (
    <div className={styles.surface}>
      <h2>{label}</h2>
      <p className="mt-3 text-sm text-warm-gray">
        This section couldn’t load. <Link href="/admin" className="underline" prefetch={false}>Try again</Link>
      </p>
    </div>
  );
}

export default async function AdminOverview() {
  // Each report stands alone. Keep the shipping queue usable even if the
  // analytics view or a separate service is unavailable.
  const [report, queue, counts, mission, catalog] = await Promise.all([
    getSalesReport().catch(() => null),
    loadOrderQueue(orderQueue({ status: "to-ship" })).catch(() => null),
    getWorkCounts().catch(() => null),
    getMissionTotals().catch(() => null),
    readCatalog().catch(() => null),
  ]);
  const demo = !isLaceDbConfigured();
  const stock = catalog?.products.filter(p => p.active).flatMap(p => p.product_variants
    .filter(v => v.stock <= v.low_stock_alert || v.stock === 0)
    .map(v => ({ name: p.name, slug: p.slug, color: v.variant_name, stock: v.stock, id: v.id, sku: v.sku, threshold: v.low_stock_alert })));
  const tasks = [
    { title: "To ship", value: queue?.count, icon: Truck, href: toShip },
    { title: "New messages", value: counts?.messages, icon: Inbox, href: "/admin/inbox" },
    { title: "Approvals", value: counts?.approvals, icon: ShieldCheck, href: "/admin/approvals" },
  ];

  return (
    <div className={styles.overview}>
      <header className={styles.head}>
        <div>
          <h1>Store overview</h1>
          <p className="text-sm text-warm-gray mt-1">
            {demo ? "Sample data" : "Store activity"}{report && ` · ${dayLabel(report[report.length - 1].day, true)}`}
          </p>
        </div>
        <Link className={styles.ask} href="/admin/chat"><Sparkles size={16} /> Ask Vela</Link>
      </header>

      <nav className={styles.tiles} aria-label="Open work">
        {tasks.map(({ title, value, icon: Icon, href }) => (
          <Link className={styles.tile} key={title} href={href}>
            <span><Icon size={18} />{title}</span>
            <strong data-unavailable={value === undefined}>{value ?? "Unavailable"}</strong>
            <ArrowUpRight size={17} />
          </Link>
        ))}
        <StockTile stock={stock} demo={demo} />
      </nav>

      <OperationsLinks
        demo={demo}
        stock={stock}
        toShip={queue?.count}
        visibleHold={!!queue?.orders.some(order => order.inventory_hold)}
        approvals={counts?.approvals}
        messages={counts?.messages}
      />

      <div className={styles.sections}>
        {report ? <SalesReport days={report} demo={demo} /> : <Unavailable label="Sales" />}
        {queue ? (
          <section className={styles.surface} aria-labelledby="fulfillment">
            <div className={styles.head}>
              <h2 id="fulfillment">Awaiting shipment</h2>
              <Link href={toShip} className={styles.link}>View all <ArrowRight size={15} /></Link>
            </div>
            <p className={styles.note}>Paid and processing · Oldest first</p>
            <div className={styles.rows}>
              {queue.orders.slice(0, 4).map(order => (
                <Link className={styles.row} key={order.id} href={`/admin/orders/${encodeURIComponent(order.order_number)}?status=to-ship`}>
                  <span>
                    {order.customer_name || order.customer_email}
                    <small>{order.order_number} · {dayLabel(order.created_at)}{order.inventory_hold && " · Stock hold"}</small>
                  </span>
                  <span>{formatCentsExact(order.total_cents)}</span>
                  <ArrowUpRight size={16} />
                </Link>
              ))}
              {!queue.count && <p className={styles.note}>All caught up. New paid orders will appear here.</p>}
            </div>
          </section>
        ) : <Unavailable label="Shipping" />}
        {stock ? <StockAlerts stock={stock} demo={demo} /> : <Unavailable label="Stock alerts" />}
        <div className={styles.stack}>
          {mission ? (
            <section className={styles.surface}>
              <div className={styles.head}>
                <h2>Giving</h2>
                <Link className={styles.link} href="/admin/mission"><Heart size={16} /> Mission</Link>
              </div>
              <p className={styles.note}>All {mission.committed} pledged veils by delivery stage</p>
              <div className={styles.ledger}>
                {(["pending", "assigned", "delivered"] as const).map(status => (
                  <Link href={`/admin/mission?status=${status}`} key={status}>
                    <strong>{mission[status]}</strong>{status}
                  </Link>
                ))}
              </div>
            </section>
          ) : <Unavailable label="Giving" />}
          <Link href="/admin/inbox?filter=traveler" className={styles.traveler}>
            <span>Traveler Collection</span>
            <h2>Contributor inbox</h2>
            <p>{counts ? `${counts.traveler} new · ` : ""}Review stories and church suggestions privately.</p>
            <ArrowUpRight size={19} />
          </Link>
        </div>
      </div>
      <StartHereCard />
    </div>
  );
}
