import Link from "@/components/StoreLink";
import { getLocale } from "@/lib/i18n";

export default async function AccountPage({ params }: { params: Promise<{ lang: string }> }) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return (
    <>
      <div className="mb-8 grid gap-8 border-b border-border pb-10 sm:grid-cols-2 sm:gap-14">
        <section>
          <h2 className="font-heading text-3xl">{es ? "Pedidos" : "Orders"}</h2>
          <p className="mt-3 mb-2 leading-relaxed text-warm-gray">
            {es
              ? "Consulta el estado y el total de cada pedido, así como cuántos velos apartamos para donar."
              : "Review your purchases, order status and totals, including the number of veils set aside for giving."}
          </p>
          <Link href="/account/orders" className="studio-link underline underline-offset-4">
            {es ? "Ver mis pedidos" : "View your orders"}
          </Link>
        </section>
        <section>
          <h2 className="font-heading text-3xl">{es ? "Velos donados" : "Veils Gifted"}</h2>
          <p className="mt-3 mb-2 leading-relaxed text-warm-gray">
            {es
              ? "Por cada velo que compras, apartamos otro para una hermana que lo necesita. Los líderes de su iglesia nos ayudan a hacérselo llegar."
              : "For every veil you buy, we set aside one for another woman. Local church leaders help us reach her."}
          </p>
          <Link href="/mission#giving" className="studio-link underline underline-offset-4">
            {es ? "Cómo donamos los velos" : "How giving works"}
          </Link>
        </section>
      </div>
      <Link href="/shop" className="studio-button">{es ? "Ver velos" : "Shop Veils"}</Link>
    </>
  );
}
