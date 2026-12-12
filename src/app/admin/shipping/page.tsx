import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getLaceDb } from "@/lib/db";
import { getAdminActorFromCookies } from "@/lib/admin-auth";
import { loadShipping, SHIPPING_PAGE_SIZE } from "@/lib/lace/shipping-data";
import ShippingDesk from "./ShippingDesk";
import "./print.css";

export const dynamic = "force-dynamic";

export default async function ShippingPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; page?: string }>;
}) {
  const db = getLaceDb();
  if (db) {
    // A layout can render in parallel with its children. Check access before
    // looking up any recipient details with the server's service-role client.
    const actor = await getAdminActorFromCookies();
    if (!actor) redirect("/login?next=/admin/shipping");
    if (actor.role !== "owner" && actor.role !== "staff") redirect("/?notice=admin-access-needed");
  }
  const params = await searchParams;
  const shipped = params.view === "shipped";
  const page = /^[1-9]\d{0,6}$/.test(params.page ?? "") ? Number(params.page) : 1;
  const href = (n: number) => `/admin/shipping?${shipped ? "view=shipped&" : ""}page=${n}`;
  const result = await loadShipping(db, shipped, page).catch(() => null);
  if (result && page > 1 && result.orders.length === 0) redirect(href(1));
  const pages = Math.ceil((result?.count ?? 0) / SHIPPING_PAGE_SIZE);
  const tab = (active: boolean) => `inline-flex min-h-11 items-center rounded-lg px-4 text-sm font-medium ${active ? "bg-burgundy text-white" : "hover:text-burgundy"}`;

  return (
    <div className="mx-auto max-w-6xl space-y-5 text-ink wrap-anywhere">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-4xl sm:text-5xl">Shipping</h1>
          <p className="mt-2 text-sm text-warm-gray">
            {db ? "Private order details · Keep printed copies secure." : "Sample orders · Read only · Do not ship."}
          </p>
        </div>
        <Link href="/admin/orders" className="inline-flex items-center gap-2 text-sm text-burgundy hover:underline">
          All orders <ArrowRight size={16} />
        </Link>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Shipping queues" className="inline-flex rounded-xl border border-border bg-paper p-1">
          <Link href="/admin/shipping" className={tab(!shipped)} aria-current={shipped ? undefined : "page"}>Awaiting shipment</Link>
          <Link href="/admin/shipping?view=shipped" className={tab(shipped)} aria-current={shipped ? "page" : undefined}>Shipped</Link>
        </nav>
        {result && (
          <p className="text-xs text-warm-gray">
            {result.count} order{result.count !== 1 && "s"} · {shipped ? "Most recent first" : "Oldest first"}
          </p>
        )}
      </div>
      {!result ? (
        <p role="alert" className="rounded-xl border border-border bg-paper p-6 text-sm">
          Shipping orders couldn’t load. <Link className="underline" href={href(page)}>Try again</Link>
        </p>
      ) : (
        <ShippingDesk key={href(page)} orders={result.orders} shipped={shipped} demo={!db} />
      )}
      {pages > 1 && (
        <nav aria-label="Shipping pages" className="flex justify-between text-sm text-burgundy">
          <span>{page > 1 && <Link href={href(page - 1)}>Previous</Link>}</span>
          <span className="text-warm-gray">Page {page} of {pages}</span>
          <span>{page < pages && <Link href={href(page + 1)}>Next</Link>}</span>
        </nav>
      )}
    </div>
  );
}
