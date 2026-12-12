"use client";

export default function CatalogError({ retry }: { retry: () => void }) {
  return (
    <section className="bg-white border border-border rounded-xl p-6" role="alert">
      <h1 className="text-3xl text-ink mb-2">Catalog unavailable</h1>
      <p className="text-sm text-warm-gray mb-5">We couldn’t load the catalog. Retry before making any changes.</p>
      <button onClick={retry} className="bg-burgundy px-4 py-2 text-white text-sm rounded-lg">Try again</button>
    </section>
  );
}
