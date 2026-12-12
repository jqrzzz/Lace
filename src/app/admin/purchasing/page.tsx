import Link from "next/link";
import { readPurchasing } from "@/lib/lace/purchasing-data";
import Purchasing from "./Purchasing";

export const dynamic = "force-dynamic";

export default async function PurchasingPage({ searchParams }: { searchParams: Promise<{ sku?: string }> }) {
  const ledger = await readPurchasing();
  if (!ledger) {
    return (
      <section className="rounded-2xl border border-border bg-white p-6">
        <h1 className="text-3xl text-ink mb-2">Purchasing</h1>
        <p className="text-sm text-warm-gray">Only owners can see supplier contacts and purchasing costs.</p>
        <Link className="inline-block text-sm text-burgundy mt-4 underline" href="/admin">Back to overview</Link>
      </section>
    );
  }
  const { sku } = await searchParams;
  return <Purchasing {...ledger} sku={typeof sku === "string" ? sku : undefined} />;
}
