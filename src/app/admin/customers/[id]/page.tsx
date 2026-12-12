import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ClipboardList,
  Inbox,
  Mail,
  Phone,
  ScrollText,
  User,
} from "lucide-react";
import { getCustomerFull } from "@/lib/lace/queries";
import { listAuditForEntity } from "@/lib/agent/store";
import { formatCents, timeAgo } from "@/lib/format";
import { careHistory, customerAccess } from "../access";
import { careSummary } from "../care";
import Reminder from "../Reminder";
import StatusBadge from "@/components/ui/StatusBadge";

export const dynamic = "force-dynamic";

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

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function CustomerDetailPage({ params }: PageProps) {
  const { demo, owner, ownerId } = await customerAccess();
  const { id } = await params;
  const customer = await getCustomerFull(id);
  if (!customer) notFound();

  const { waiting, open, reason } = careSummary(customer);
  const [audit, reminders] = await Promise.all([
    listAuditForEntity("customer", customer.id), careHistory(ownerId, customer.id),
  ]);
  const aov =
    customer.total_orders > 0
      ? Math.round(customer.total_spent_cents / customer.total_orders)
      : 0;

  return (
    <div className="text-ink [overflow-wrap:anywhere]">
      <div className="mb-6">
        <Link
          href="/admin/customers"
          className="inline-flex items-center gap-1.5 text-xs text-warm-gray hover:text-ink mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          All customers
        </Link>
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="font-heading text-3xl text-ink mb-1">
              {customer.name || customer.email}
            </h1>
            <p className="text-sm text-warm-gray">
              Customer since {formatDate(customer.created_at)}
            </p>
          </div>
          {customer.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {customer.tags.map((t) => (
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
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          {/* Lifetime stats */}
          <div className="grid sm:grid-cols-3 gap-3">
            <Stat
              label="Lifetime orders"
              value={customer.total_orders.toString()}
            />
            <Stat
              label="Lifetime spend"
              value={formatCents(customer.total_spent_cents)}
            />
            <Stat label="Avg order" value={formatCents(aov)} />
          </div>

          <section className="bg-paper rounded-2xl border border-border p-5 text-sm space-y-3">
            <h2 className="text-2xl">Next steps</h2>
            <p>{waiting.length
              ? <>{waiting.length} recent {waiting.length === 1 ? "message needs" : "messages need"} a reply.{" "}
                <Link href={`/admin/inbox/${encodeURIComponent(waiting[0].id)}`} className="text-burgundy underline underline-offset-4">
                  Review the oldest question
                </Link>{" "}({timeAgo(waiting[0].created_at)}).
              </>
              : <>No unanswered questions shown here.{" "}
                <Link href="/admin/inbox" className="text-burgundy underline underline-offset-4">Check Inbox</Link>
              </>}
            </p>
            {!!open.length && <p>
              {open.length} active {open.length === 1 ? "order" : "orders"}.{" "}
              <Link href={`/admin/orders/${encodeURIComponent(open[0].order_number)}`} className="text-burgundy underline underline-offset-4">
                {open[0].status === "shipped" ? "Check tracking for" : "Check fulfillment for"} {open[0].order_number}
              </Link>
            </p>}
            <p className="text-xs text-warm-gray">Shows up to 50 recent messages matched by email. Private Traveler stories stay separate.</p>
          </section>

          {/* Order history */}
          <div className="bg-paper rounded-2xl border border-border-light overflow-hidden">
            <div className="px-5 py-4 border-b border-border-light flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-gold" />
              <h2 className="font-medium text-ink text-sm uppercase tracking-wide">
                Order history
              </h2>
              <span className="ml-auto text-xs text-warm-gray">
                {customer.orders.length} order
                {customer.orders.length === 1 ? "" : "s"}
              </span>
            </div>
            {customer.orders.length === 0 ? (
              <p className="px-5 py-8 text-sm text-warm-gray text-center">
                No orders yet.
              </p>
            ) : (
              <ul className="text-sm divide-y divide-border-light">
                {customer.orders.map(o => (
                  <li key={o.id}>
                    <Link href={`/admin/orders/${encodeURIComponent(o.order_number)}`} prefetch={false}
                      className="flex flex-wrap gap-3 justify-between items-center p-5 hover:bg-cream/30">
                      <div>
                        <span className="font-medium text-burgundy underline underline-offset-4">{o.order_number}</span>
                        <p className="text-warm-gray mt-1">{o.item_count} item{o.item_count === 1 ? "" : "s"} · {timeAgo(o.created_at)}</p>
                      </div>
                      <div className="flex flex-wrap gap-3 items-center">
                        <StatusBadge kind="order" status={o.status} />
                        <span className="font-medium">{formatCents(o.total_cents)}</span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Inbox conversations */}
          <div className="bg-paper rounded-2xl border border-border-light overflow-hidden">
            <div className="px-5 py-4 border-b border-border-light flex items-center gap-2">
              <Inbox className="w-4 h-4 text-gold" />
              <h2 className="font-medium text-ink text-sm uppercase tracking-wide">
                Inbox conversations
              </h2>
              <span className="ml-auto text-xs text-warm-gray">
                {customer.inbox_messages.length} message
                {customer.inbox_messages.length === 1 ? "" : "s"}
              </span>
            </div>
            {customer.inbox_messages.length === 0 ? (
              <p className="px-5 py-8 text-sm text-warm-gray text-center">
                No recent messages shown.
              </p>
            ) : (
              <ul className="divide-y divide-border-light/60">
                {customer.inbox_messages.map((m) => (
                  <li key={m.id} className="px-5 py-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-3 mb-1">
                      <Link href={`/admin/inbox/${encodeURIComponent(m.id)}`} prefetch={false}
                        className="text-sm text-burgundy underline underline-offset-4 font-medium">
                        {m.subject || "(no subject)"}
                      </Link>
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        <StatusBadge kind="inbox" status={m.status} />
                        <span className="text-xs text-warm-gray">
                          {timeAgo(m.created_at)}
                        </span>
                      </div>
                    </div>
                    <p className="text-sm text-warm-gray line-clamp-2">
                      {m.message}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Audit timeline */}
          <div className="bg-paper rounded-2xl border border-border-light overflow-hidden">
            <div className="px-5 py-4 border-b border-border-light flex items-center gap-2">
              <ScrollText className="w-4 h-4 text-warm-gray" />
              <h2 className="font-medium text-ink text-sm uppercase tracking-wide">
                Timeline
              </h2>
            </div>
            {audit.length === 0 ? (
              <p className="px-5 py-8 text-sm text-warm-gray text-center">
                Nothing logged for this customer yet.
              </p>
            ) : (
              <ol className="divide-y divide-border-light/60">
                {audit.map((e) => (
                  <li key={e.id} className="px-5 py-3 text-sm">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <span className="text-ink">{e.action}</span>
                      <span className="text-xs text-warm-gray whitespace-nowrap">
                        {timeAgo(e.created_at)}
                      </span>
                    </div>
                    <p className="text-xs text-warm-gray mt-0.5">
                      {e.actor_label}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        <div className="space-y-4">
          {owner && <Reminder initial={reminders} id={customer.id} key={customer.id} demo={demo} reason={reason} today={new Date().toISOString().slice(0,10)} />}
          <div className="bg-paper rounded-2xl border border-border-light p-5">
            <div className="flex items-center gap-2 mb-3">
              <User className="w-4 h-4 text-gold" />
              <h2 className="font-medium text-ink text-sm uppercase tracking-wide">
                Contact
              </h2>
            </div>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2">
                <Mail className="w-3.5 h-3.5 text-warm-gray mt-0.5 flex-shrink-0" />
                <a
                  href={`mailto:${encodeURIComponent(customer.email).replace("%40","@")}`}
                  className="text-burgundy hover:underline break-all"
                >
                  {customer.email}
                </a>
              </div>
              {customer.phone && (
                <div className="flex items-start gap-2">
                  <Phone className="w-3.5 h-3.5 text-warm-gray mt-0.5 flex-shrink-0" />
                  <a
                    href={`tel:${customer.phone.replace(/[^+0-9]/g,"")}`}
                    className="text-ink hover:text-burgundy"
                  >
                    {customer.phone}
                  </a>
                </div>
              )}
            </div>
            <div className="mt-4 pt-4 border-t border-border-light text-xs">
              <p className="text-warm-gray">
                Marketing opt-in:{" "}
                <span className="text-ink">
                  {customer.marketing_opt_in ? "yes" : "no"}
                </span>
              </p>
            </div>
          </div>

          <div className="bg-paper rounded-2xl border border-border-light p-5">
            <div className="text-[11px] uppercase tracking-wide text-warm-gray mb-2">
              Order window
            </div>
            <div className="space-y-2 text-sm">
              <div>
                <p className="text-xs text-warm-gray">First order</p>
                <p className="text-ink">
                  {customer.first_ordered_at
                    ? formatDate(customer.first_ordered_at)
                    : "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-warm-gray">Last order</p>
                <p className="text-ink">
                  {customer.last_ordered_at
                    ? formatDate(customer.last_ordered_at)
                    : "—"}
                </p>
              </div>
            </div>
          </div>

          {customer.notes && (
            <div className="bg-paper rounded-2xl border border-border-light p-5">
              <div className="text-[11px] uppercase tracking-wide text-warm-gray mb-2">
                Notes
              </div>
              <p className="text-sm text-ink whitespace-pre-line">
                {customer.notes}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-paper rounded-2xl border border-border-light p-4">
      <p className="text-[10px] uppercase tracking-wide text-warm-gray">
        {label}
      </p>
      <p className="text-2xl font-heading text-ink mt-1">{value}</p>
    </div>
  );
}
