import Link from "next/link";
import { listCustomers } from "@/lib/lace/queries";
import { formatCents, timeAgo } from "@/lib/format";
import { customerAccess } from "./access";

export const dynamic = "force-dynamic";

interface CustomersPageProps {
  searchParams: Promise<{ q?: string | string[] }>;
}

export default async function AdminCustomersPage({ searchParams }: CustomersPageProps) {
  const { demo, owner } = await customerAccess();
  const { q } = await searchParams;
  const search = typeof q === "string" ? q.trim() : "";
  // listCustomers builds a PostgREST OR filter from this term.
  const invalid = Array.isArray(q) || search.length > 160 || /[(),*"\\\p{Cc}]/u.test(search);
  const customers = invalid ? null :
    await listCustomers({ search, limit: 100, requireResult: true }).catch(() => null);
  return (
    <div className="text-ink [overflow-wrap:anywhere]">
      <h1 className="font-heading text-3xl mb-2">Customers</h1>
      <p className="text-warm-gray text-sm">
        {demo && "Sample records · "}Open a record to review orders and recent messages.
      </p>
      <div className="flex flex-wrap items-center gap-4 text-burgundy text-sm mt-3 mb-7 underline-offset-4">
        <Link href="/admin/inbox" className="underline">Open Inbox</Link>
        {owner && <Link href="/admin/follow-ups" className="underline">Open Follow-ups</Link>}
      </div>
      <form className="mb-5 flex flex-wrap gap-2 items-end" action="/admin/customers" method="get" role="search">
        <label className="text-sm grow max-w-sm min-w-0">Name or email
          <input type="search" name="q" defaultValue={search} maxLength={160}
            className="block mt-1 w-full border border-border rounded-lg bg-paper px-3 py-2.5 text-base" />
        </label>
        <button className="bg-[#682839] text-white text-sm px-4 rounded-lg h-12">Search</button>
        {(search || invalid) && <Link href="/admin/customers" className="text-sm text-burgundy p-3 underline">Clear</Link>}
      </form>
      {invalid ? <p role="alert">Try a shorter name or email without special characters.</p> :
        !customers ? <p role="alert">Customer records are unavailable. Refresh to try again.</p> :
        customers.length === 0 ? <p>{search ? "No matches. Try another name or email." : "Customers appear here when orders come in."}</p> : (
        <>
          <p className="text-sm text-warm-gray mb-3">
            Showing {customers.length === 100 ? "the first 100" : customers.length} {customers.length === 1 ? "customer" : "customers"}
            {search && " matching your search"}.
          </p>
          <ul className="bg-paper rounded-xl border border-border-light divide-y divide-border-light">
            {customers.map(c => (
              <li key={c.id}>
                <Link href={`/admin/customers/${encodeURIComponent(c.id)}`} prefetch={false}
                  className="grid gap-3 md:grid-cols-[1fr_auto] items-center p-4 text-sm hover:bg-cream/60">
                  <div>
                    <p className="font-medium underline underline-offset-4 text-burgundy">{c.name || c.email}</p>
                    {c.name && <p className="text-warm-gray mt-1">{c.email}</p>}
                    {!!c.tags.length && <p className="text-xs mt-2">{c.tags.join(" · ")}</p>}
                  </div>
                  <div className="md:text-right">
                    <p>{c.total_orders} {c.total_orders === 1 ? "order" : "orders"} · {formatCents(c.total_spent_cents)}</p>
                    {c.last_ordered_at && <p className="text-warm-gray mt-1">Last order {timeAgo(c.last_ordered_at)}</p>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
