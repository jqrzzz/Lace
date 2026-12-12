"use client";

export default function PurchasingError({ retry }: { retry: () => void }) {
  return (
    <section className="rounded-2xl border border-border bg-white p-6" role="alert">
      <h1 className="text-3xl text-ink mb-2">Purchasing unavailable</h1>
      <p className="text-sm text-warm-gray mb-5">We couldn’t load the full ledger. Check the purchasing database connection and try again.</p>
      <button onClick={retry} className="bg-burgundy px-4 py-2 text-white text-sm rounded-lg">Try again</button>
    </section>
  );
}
