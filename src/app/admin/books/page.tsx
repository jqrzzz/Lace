import Link from "next/link";
import { isLaceDbConfigured } from "@/lib/db";
import { BooksAccessError, getBooksMonth, SAMPLE_MONTH } from "@/lib/lace/books-data";
import { validMonth } from "@/lib/lace/books-ledger";
import Books from "./Books";

export const dynamic = "force-dynamic";

export default async function BooksPage({ searchParams }: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { month: requested } = await searchParams;
  const today = new Date().toISOString().slice(0, 10);
  const month = validMonth(requested) && requested <= today.slice(0, 7)
    ? requested : isLaceDbConfigured() ? today.slice(0, 7) : SAMPLE_MONTH;
  let report;
  try {
    report = await getBooksMonth(month);
  } catch (error) {
    const denied = error instanceof BooksAccessError;
    return (
      <section className="rounded-2xl border border-border bg-paper p-7 text-ink">
        <h1 className="text-3xl mb-3">{denied ? "Owner access required" : "Books unavailable"}</h1>
        <p className="text-sm text-warm-gray mb-4">{denied
          ? "Only the store owner can view receipts and expenses."
          : "We couldn’t load the complete ledger. Check the connection and confirm that the books migration has been applied."}</p>
        <Link className="text-burgundy underline text-sm" href="/admin">Back to overview</Link>
      </section>
    );
  }
  return <Books key={month} report={report} today={today} />;
}
