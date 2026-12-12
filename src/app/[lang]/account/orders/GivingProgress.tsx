import Link from "@/components/StoreLink";
import type { Locale } from "@/lib/i18n";
import type { MissionGiftStatus } from "@/lib/lace/types";

export type AccountGift = {
  status: MissionGiftStatus;
  quantity: number;
  verified: boolean;
  delivered_at: string | null;
};

export function giftSummary(gifts: AccountGift[]) {
  const totals = { pending: 0, allocated: 0, shipped: 0, delivered: 0, verified: 0 };
  let latest: string | null = null;
  for (const gift of gifts) {
    if (gift.status === "delivered") {
      if (gift.delivered_at && (!latest || new Date(gift.delivered_at) > new Date(latest))) {
        latest = gift.delivered_at;
      }
      if (gift.verified) {
        totals.verified += gift.quantity;
        continue;
      }
    }
    totals[gift.status] += gift.quantity;
  }
  return { totals, latest };
}

export default function GivingProgress({ gifts, lang }: { gifts: AccountGift[]; lang: Locale }) {
  const es = lang === "es";
  if (!gifts.length) return null;
  const { totals, latest } = giftSummary(gifts);
  const stages = [
    ["pending", "Set aside", "Apartados"],
    ["allocated", "Assigned to a community", "Asignados a una comunidad"],
    ["shipped", "In transit", "En camino"],
    ["delivered", "Arrival recorded", "Con entrega registrada"],
    ["verified", "Delivery verified", "Con entrega verificada"],
  ] as const;

  return (
    <section className="mt-4 border-l border-burgundy pl-4" aria-label={es ? "Estado de los velos para donar" : "Matching gift updates"}>
      <h4 className="font-heading text-2xl">{es ? "Los velos que compartes" : "The veils you’re sharing"}</h4>
      <dl className="my-2 space-y-2">
        {stages.map(([key, en, spanish]) => totals[key] > 0 && (
          <div className="flex justify-between gap-4" key={key}>
            <dt>{es ? spanish : en}</dt>
            <dd className="tabular-nums">{totals[key]}</dd>
          </div>
        ))}
      </dl>
      {latest && <p className="text-sm text-warm-gray">
        {es ? "Última entrega el " : "Latest arrival on "}
        <time dateTime={latest}>{new Date(latest).toLocaleDateString(es ? "es-MX" : "en-US",
          { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })}</time>.
      </p>}
      <p className="mt-2 text-sm text-warm-gray">{es
        ? "Los velos para donar viajan por separado. Solo las entregas con permiso aparecen en el informe público."
        : "Your matching gifts travel separately. Only deliveries with permission appear in the public report."}</p>
      <Link className="studio-link" href="/impact">{es ? "Ver informe de entregas" : "See the giving report"}</Link>
    </section>
  );
}
