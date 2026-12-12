import Link from "next/link";
import { Gift, Heart, MapPin, PackageCheck } from "lucide-react";
import { getMissionPage, type MissionView } from "@/lib/lace/mission-data";
import PendingGiftRow from "./PendingGiftRow";
import AllocatedGiftRow from "./AllocatedGiftRow";

export const dynamic = "force-dynamic";

const headings = {
  pending: "Awaiting assignment",
  assigned: "Assigned and shipped",
  delivered: "Delivered",
  communities: "Active communities",
};
const empty = {
  pending: "No gifts need a community right now.",
  assigned: "No assigned gifts are awaiting delivery.",
  delivered: "Confirmed deliveries will appear here.",
  communities: "No active communities. Add one in the mission_recipients table in Supabase.",
};
const filters = Object.keys(headings) as MissionView[];

function giftDate(value: string | null) {
  if (!value) return "date unknown";
  return new Date(value).toLocaleDateString("en-US", {
    month: "short", day: value.length > 7 ? "numeric" : undefined, year: "numeric", timeZone: "UTC",
  });
}

type Props = { searchParams: Promise<{ status?: string; page?: string }> };

export default async function AdminMissionPage({ searchParams }: Props) {
  const params = await searchParams;
  const view = filters.find((v) => v === params.status) ?? "pending";
  const { totals, counts, page, pages, gifts, communities } = await getMissionPage(view, Number(params.page));

  const stats = [
    { icon: Gift, label: "Veils committed", value: totals.committed, hint: "All stages combined" },
    { icon: MapPin, label: "Pending", value: totals.pending, hint: "Need a community" },
    { icon: PackageCheck, label: "Assigned", value: totals.assigned, hint: "Includes shipped veils" },
    { icon: Heart, label: "Delivered", value: totals.delivered, hint: "Confirmed arrivals" },
  ];
  const pageHref = (n: number) => `/admin/mission?status=${view}&page=${n}`;

  return (
    <div className="wrap-anywhere">
      <h1 className="font-heading text-3xl text-charcoal mb-1">Mission</h1>
      <p className="text-sm text-warm-gray max-w-2xl mb-5">
        Assign each gift to a community and record its arrival. Totals count veils.
        Each gift below can include more than one veil.
      </p>
      {totals.demo && (
        <p className="mb-5 text-sm bg-cream rounded-xl p-3">
          Demo only. These are sample communities and deliveries.{" "}
          <Link href="/admin/mission?status=delivered" className="underline text-burgundy">See sample gifts</Link>
        </p>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {stats.map((s) => (
          <div key={s.label} className="bg-white rounded-2xl border border-border-light p-4">
            <div className="flex items-center gap-1 justify-between mb-2">
              <span className="text-xs uppercase tracking-wide text-warm-gray">{s.label}</span>
              <s.icon aria-hidden className="size-4 shrink-0 text-gold-dark" />
            </div>
            <p className="text-3xl font-heading text-charcoal">{s.value.toLocaleString("en-US")}</p>
            <p className="text-xs text-warm-gray mt-1">{s.hint}</p>
          </div>
        ))}
      </div>

      <nav aria-label="Mission lists" className="flex flex-wrap gap-2 mb-5">
        {filters.map((key) => (
          <Link
            key={key}
            href={`/admin/mission?status=${key}`}
            aria-current={key === view ? "page" : undefined}
            className="rounded-full border border-border px-3 py-2 text-sm text-warm-gray hover:border-burgundy aria-[current=page]:text-burgundy aria-[current=page]:bg-blush/30 aria-[current=page]:border-burgundy"
          >
            <span className="capitalize">{key}</span> ({counts[key]})
          </Link>
        ))}
      </nav>

      <section>
        <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
          <h2 className="font-heading text-xl text-charcoal">{headings[view]}</h2>
          {counts[view] > 0 && view !== "communities" && (
            <span className="text-xs text-warm-gray">
              {counts[view]} {counts[view] === 1 ? "gift" : "gifts"} · {view === "delivered" ? "Newest first" : "Oldest first"}
            </span>
          )}
        </div>
        {counts[view] === 0 && (
          <p className="bg-white rounded-2xl border border-border-light p-8 text-center text-sm text-warm-gray">
            {empty[view]}
          </p>
        )}

        {view === "communities" ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {communities.map((r) => (
              <article key={r.id} className="bg-white rounded-2xl border border-border-light p-4">
                <h3 className="text-base text-charcoal">{r.flag_emoji} {r.community}</h3>
                <p className="text-xs text-warm-gray mb-3">{r.city}, {r.country}</p>
                <p className="text-sm text-burgundy">Veils delivered · {totals.byRecipient.get(r.id) ?? 0}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {gifts.map((g) => {
              const order = g.orders;
              const recipient = g.mission_recipients;
              const date = g.status === "delivered" ? g.delivered_at
                : g.status === "shipped" ? g.shipped_at
                : g.status === "allocated" ? g.allocated_at : g.created_at;
              return (
                <article key={g.id} className="bg-white border border-border-light rounded-2xl p-4">
                  <div className="flex items-baseline justify-between gap-2 flex-wrap">
                    <h3 className="text-lg text-charcoal">
                      {g.quantity} {g.quantity === 1 ? "veil" : "veils"}
                      {view !== "pending" && ` · ${recipient?.community ?? "Community unavailable"}`}
                    </h3>
                    <p className="text-xs text-warm-gray">
                      {({ pending: "Committed", allocated: "Assigned", shipped: "Shipped", delivered: "Delivered" })[g.status]}
                      {" · "}{giftDate(date)}
                    </p>
                  </div>
                  {recipient && <p className="text-sm text-warm-gray">{recipient.city}, {recipient.country}</p>}
                  {order && (
                    <p className="mt-1 text-sm text-warm-gray">
                      {order.order_number && (
                        <Link className="underline underline-offset-2 text-burgundy mr-2"
                          href={`/admin/orders/${encodeURIComponent(order.order_number)}`}>
                          {order.order_number}
                        </Link>
                      )}
                      {order.customer_name || order.customer_email}
                    </p>
                  )}
                  {g.status === "pending" && <PendingGiftRow id={g.id} recipients={communities} />}
                  {(g.status === "allocated" || g.status === "shipped") && <AllocatedGiftRow id={g.id} />}
                  {g.status === "delivered" && g.story && (
                    <p className="mt-3 text-sm text-warm-gray whitespace-pre-wrap">{g.story}</p>
                  )}
                </article>
              );
            })}
          </div>
        )}
        {pages > 1 && (
          <nav aria-label="Mission pages" className="mt-5 flex items-center gap-5 text-sm text-burgundy">
            {page > 1 && <Link href={pageHref(page - 1)}>Previous</Link>}
            <span className="text-warm-gray">Page {page} of {pages}</span>
            {page < pages && <Link href={pageHref(page + 1)}>Next</Link>}
          </nav>
        )}
      </section>
      <div className="mt-10 pt-6 border-t border-border-light text-center">
        <Link href="/mission" className="text-xs text-warm-gray hover:text-charcoal">
          See the public mission page →
        </Link>
      </div>
    </div>
  );
}
