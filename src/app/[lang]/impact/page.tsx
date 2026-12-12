import Link from "@/components/StoreLink";
import JsonLd from "@/components/JsonLd";
import { getLocale, type LocaleParams } from "@/lib/i18n";
import { getImpact } from "@/lib/lace/impact";
import { pageMetadata, breadcrumbs } from "@/lib/seo";
import Report from "./Report";
import s from "./Impact.module.css";

export const dynamic = "force-dynamic";
type Props = { params: LocaleParams };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  return pageMetadata("/impact", lang === "es" ? "Informe de entregas de velos" : "The Giving Report",
    lang === "es" ? "Conoce cómo confirmamos y publicamos las entregas de velos por ciudad y por año. Solicita velos para una iglesia."
      : "Learn how we confirm and publish veil deliveries by city and year. Read our giving report or request veils for a church.",
    "/impact/opengraph-image", lang);
}

export default async function GivingReport({ params }: Props) {
  const [lang, report] = await Promise.all([getLocale(params), getImpact().catch(() => null)]);
  const es = lang === "es";
  return (
    <article className={s.article}>
      <JsonLd data={breadcrumbs([[es ? "Informe de entregas" : "Giving report", "/impact"]], lang)} />
      <header className={s.title}>
        <p>{es ? "Lace by La Luz · Nuestra misión" : "Lace by La Luz · Our mission"}</p>
        <h1>{es ? <>Informe de <em>entregas</em></> : <>The giving <em>report</em></>}</h1>
        <p>{es ? "Por cada velo que compras, apartamos otro para una hermana. Aquí contamos los que llegan a su destino." : "For every veil you buy, we set one aside for a sister. Here we count the ones that reach their destination."}</p>
      </header>
      {!report ? (
        <p className={s.empty}>{es ? "El informe no está disponible en este momento. Vuelve a intentarlo más tarde." : "The report is temporarily unavailable. Please check back later."}</p>
      ) : report.entries.length === 0 ? (
        <p className={s.empty}>{es ? "Aún no hay entregas aprobadas para su publicación." : "No deliveries have been approved for publication yet."}</p>
      ) : <Report report={report} lang={lang} />}
      <section className={s.method}>
        <div>
          <h2>{es ? "Cómo contamos" : "What counts"}</h2>
          <p>{es
            ? "Sumamos los velos por ciudad y año de entrega en horario UTC. Solo incluimos entregas con comprobante revisado y autorización para publicar. No contamos promesas, envíos en camino ni entregas privadas."
            : "We add up veils by city and year of delivery in UTC. Only deliveries with reviewed evidence and publication approval count here. Pledges, shipments in transit and private deliveries are excluded."}</p>
          <p>{es
            ? "El mapa marca ciudades. Los testimonios requieren permiso aparte. Si se retira la autorización, actualizamos el informe."
            : "The map marks cities. Publishing a story requires separate permission. The report changes when permission is withdrawn."}</p>
        </div>
        <nav aria-label={es ? "Más sobre los regalos" : "More about giving"}>
          <Link className="studio-button" href="/contact?subject=church">{es ? "Solicitar velos para una iglesia" : "Request veils for a church"}</Link>
          <Link className="studio-link" href="/account/orders">{es ? "Seguir mi regalo en mis pedidos" : "Follow my gift in my orders"}</Link>
          <Link className="studio-link" href="/mission">{es ? "Cómo se entrega un velo" : "How a veil reaches her"}</Link>
        </nav>
      </section>
    </article>
  );
}
