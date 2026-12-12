"use client";

import { useLocale } from "@/components/LocaleProvider";
import { getProductReviews, reviewAggregate, REVIEWS_SOURCE } from "@/lib/reviews";

export default function Reviews({
  productName,
  productSlug,
}: {
  productName: string;
  productSlug: string;
}) {
  const es = useLocale() === "es";
  // Keep sample testimonials and comments on other products out of the storefront.
  if (REVIEWS_SOURCE !== "live") return null;
  const reviews = getProductReviews(productSlug).filter(review => review.productSlug === productSlug);
  const aggregate = reviewAggregate(reviews);
  if (!aggregate) return null;

  return (
    <section className="studio-width studio-section border-t border-border text-ink">
      <h2 className="text-[clamp(2rem,3vw,3.4rem)] leading-tight tracking-tight">{es ? <>Reseñas del <em className="text-burgundy">{productName}</em></> : <>{productName} <em className="text-burgundy">reviews</em></>}</h2>
      <p className="mt-3 text-sm text-warm-gray">
        {aggregate.average.toFixed(1)} {es ? "de" : "out of"} 5 · {aggregate.count} {es ? "reseña" : "review"}{aggregate.count !== 1 && "s"}
      </p>
      <div className="mt-8 grid sm:grid-cols-2 gap-8">
        {reviews.map(r => (
          <article key={r.id} className="pt-5 border-t border-border">
            <p className="text-xs text-warm-gray">{r.rating} {es ? "de" : "out of"} 5{r.verified && (es ? " · Compra verificada" : " · Verified purchase")}</p>
            <h3 className="mt-2 text-2xl">{r.title}</h3>
            <p className="my-4 text-sm leading-relaxed">{r.body}</p>
            <p className="text-xs text-warm-gray">{r.name} · {r.location} · {r.date}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
