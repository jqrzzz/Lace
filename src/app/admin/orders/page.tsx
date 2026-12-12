import Form from "next/form";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, ChevronRight, Search, Truck } from "lucide-react";
import { isLiveData } from "@/lib/lace/queries";
import {
  MAX_SEARCH,
  ORDER_FILTERS,
  PAGE_SIZE,
  loadOrderQueue,
  orderHref,
  orderQueue,
  type OrderParams,
} from "@/lib/lace/order-queue";
import { formatCentsExact } from "@/lib/format";
import StatusBadge from "@/components/ui/StatusBadge";

export const dynamic = "force-dynamic";

const columns = "md:grid-cols-[1.3fr_2fr_0.6fr_1fr_1fr_1rem]";
const placed = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<OrderParams>;
}) {
  const queue = orderQueue(await searchParams);
  const { page, q, status } = queue;
  const result = await loadOrderQueue(queue);
  if (result && page > 1 && !result.orders.length) {
    redirect(orderHref({ ...queue, page: 1 }));
  }
  const active = Boolean(q || status !== "all");
  const shipping = status === "to-ship";
  const count = result?.count ?? 0;
  const pages = Math.ceil(count / PAGE_SIZE);
  const offset = (page - 1) * PAGE_SIZE;

  return (
    <div className="mx-auto max-w-6xl">
      <header className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="font-heading text-4xl text-charcoal">Orders</h1>
          {!isLiveData() && (
            <p className="mt-1 text-xs text-gold-dark">Sample orders · Read only</p>
          )}
        </div>
        <Link
          href={orderHref({ q, page: 1, status: shipping ? "all" : "to-ship" })}
          className="inline-flex items-center gap-2 border border-burgundy/30 bg-ivory text-burgundy rounded-xl px-4 py-2.5 text-sm font-medium hover:bg-blush/30"
        >
          {shipping ? <ArrowLeft size={16} /> : <Truck size={16} />}
          {shipping ? "All statuses" : "To ship"}
        </Link>
      </header>

      <Form
        action="/admin/orders"
        role="search"
        key={orderHref(queue)}
        className="grid grid-cols-[1fr_auto] sm:grid-cols-[minmax(0,1fr)_auto_auto] gap-2"
      >
        <label className="relative col-span-2 sm:col-span-1">
          <span className="sr-only">Find by order number, customer name, email or tracking number</span>
          <Search size={17} aria-hidden className="absolute left-3.5 top-3.5 text-warm-gray" />
          <input
            type="search"
            name="q"
            defaultValue={q}
            maxLength={MAX_SEARCH}
            placeholder="Order, email, name or tracking"
            className="bg-paper text-charcoal placeholder:text-warm-gray text-sm border border-border h-11 w-full rounded-xl pl-10 pr-3"
          />
        </label>
        <select
          aria-label="Order status"
          name="status"
          defaultValue={status}
          className="rounded-xl border border-border bg-paper text-charcoal text-sm min-w-0 h-11 pl-3 pr-6"
        >
          {Object.entries(ORDER_FILTERS).map(([value, label]) =>
            <option key={value} value={value}>{label}</option>,
          )}
        </select>
        <button type="submit" className="rounded-xl bg-burgundy text-white px-6 h-11 text-sm font-medium hover:bg-burgundy/90">
          Search
        </button>
      </Form>

      <div className="my-5 flex gap-3 items-center justify-between text-xs text-warm-gray">
        <p role="status">
          {result && (
            <>
              {pages > 1 && `${offset + 1}–${offset + result.orders.length} of `}
              {count} order{count !== 1 && "s"}
              {shipping ? " · Paid and processing · Oldest first" : " · Newest first"}
            </>
          )}
        </p>
        {active && (
          <Link className="text-burgundy underline underline-offset-4 shrink-0" href="/admin/orders">
            Clear filters
          </Link>
        )}
      </div>

      <section aria-label="Order results" className="bg-paper rounded-2xl border border-border overflow-hidden">
        {!result ? (
          <p role="alert" className="py-16 px-4 text-center text-sm text-warm-gray">
            Orders couldn’t load.{" "}
            <Link href={orderHref(queue)} className="text-burgundy underline">Try again</Link>
          </p>
        ) : !result.orders.length ? (
          <div className="py-16 px-4 text-center">
            <h2 className="font-heading text-2xl text-charcoal">
              {active ? "No matching orders" : "No orders yet"}
            </h2>
            <p className="mt-2 text-sm text-warm-gray">
              {active ? "Try a different name or status." : "New purchases will appear here."}
            </p>
          </div>
        ) : (
          <>
            <div aria-hidden className={`hidden md:grid gap-3 ${columns} bg-ivory border-b border-border-light px-5 py-3 uppercase tracking-wider text-[11px] text-warm-gray`}>
              <span>Order</span><span>Customer</span><span>Items</span>
              <span>Status</span><span className="text-right">Total</span>
            </div>
            <ul className="divide-y divide-border-light">
              {result.orders.map((order) => (
                <li key={order.id}>
                  <Link
                    href={orderHref(queue, order.order_number)}
                    className={`group grid grid-cols-[minmax(0,1fr)_auto] ${columns} gap-x-3 gap-y-2 items-center px-4 md:px-5 py-4 hover:bg-ivory focus-visible:outline-offset-[-3px] text-sm text-charcoal`}
                  >
                    <div className="min-w-0">
                      <p className="font-medium group-hover:text-burgundy break-all">{order.order_number}</p>
                      <time dateTime={order.created_at} className="mt-1 block text-xs text-warm-gray">
                        {placed.format(new Date(order.created_at))}
                      </time>
                    </div>
                    <div className="min-w-0 col-span-2 md:col-span-1">
                      {order.customer_name && <p className="truncate">{order.customer_name}</p>}
                      <p className="text-xs mt-1 text-warm-gray [overflow-wrap:anywhere]">{order.customer_email}</p>
                      {order.tracking_number && (
                        <p className="text-xs mt-1 text-gold-dark break-all">Tracking {order.tracking_number}</p>
                      )}
                    </div>
                    <span className="text-warm-gray tabular-nums">
                      {order.item_count}
                      <span className="md:sr-only"> item{order.item_count !== 1 && "s"}</span>
                    </span>
                    <div className="row-start-1 col-start-2 md:row-auto md:col-auto justify-self-end md:justify-self-start">
                      <StatusBadge kind="order" status={order.status} />
                      {order.inventory_hold && ["paid", "processing"].includes(order.status) && (
                        <span className="block text-xs font-medium text-burgundy mt-1">Stock hold</span>
                      )}
                    </div>
                    <span className="text-right font-medium tabular-nums">{formatCentsExact(order.total_cents)}</span>
                    <ChevronRight size={15} aria-hidden className="hidden md:block text-warm-gray group-hover:text-burgundy" />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      {pages > 1 && (
        <nav aria-label="Order pages" className="grid grid-cols-3 items-center mt-5 text-sm text-burgundy">
          <div>
            {page > 1 && (
              <Link href={orderHref({ ...queue, page: page - 1 })} className="inline-flex gap-1 py-3 items-center">
                <ArrowLeft size={15} /> Previous
              </Link>
            )}
          </div>
          <span className="text-center text-warm-gray text-xs">Page {page} of {pages}</span>
          {page < pages && (
            <Link href={orderHref({ ...queue, page: page + 1 })} className="inline-flex gap-1 py-3 items-center justify-self-end">
              Next <ArrowRight size={15} />
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
