import Link from "@/components/StoreLink";
import { getLocale, type LocaleParams } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import Artwork from "../story/Artwork";
import s from "../story/Editorial.module.css";

type Props = { params: LocaleParams };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return pageMetadata(
    "/wholesale",
    es ? "Velos de encaje al mayoreo para tu tienda" : "Wholesale Lace Veils for Retailers",
    es
      ? "Solicita el catálogo de mayoreo, mínimos de compra y tiempos de entrega para tu tienda. Velos de encaje con acabados hechos a mano en Guadalajara."
      : "Request a wholesale line sheet, order minimums and lead times for lace veils hand-finished in Guadalajara. For bridal boutiques, church shops and online retailers.",
    undefined, lang,
  );
}

export default async function WholesalePage({ params }: Props) {
  const es = (await getLocale(params)) === "es";
  const questions = [
    {
      title: es ? "¿Qué incluye cada velo?" : "What comes with each veil?",
      text: es
        ? "Cada velo llega en nuestro empaque, listo para exhibirse. Podemos compartir con tu equipo guías de exhibición y contarles cómo regalamos un velo por cada uno que vendemos."
        : "Each veil arrives in our signature packaging, ready for display. We can share merchandising guides and the story behind our one-for-one giving program with your team.",
    },
    {
      title: es ? "¿Qué tiendas pueden solicitar el catálogo?" : "Who can apply?",
      text: es
        ? "Además de las tiendas de novias y de artículos religiosos, recibimos solicitudes de boutiques de moda recatada, tiendas de regalos y tiendas de museos. Cuéntanos qué buscan tus clientas en un velo."
        : "Alongside bridal and faith retailers, we welcome modest fashion boutiques, gift stores and museum shops. Tell us what your customers look for in a veil.",
    },
    {
      title: es ? "¿Cómo hago otro pedido?" : "How do I reorder?",
      text: es
        ? "La misma persona te atenderá para tu primer pedido, las reposiciones y las novedades de temporada. Si te interesa una edición limitada, pregunta por la disponibilidad y los tiempos de entrega."
        : "You’ll work with the same contact for orders, reorders and seasonal updates. Ask about lead times and availability if you’re interested in a limited edition.",
    },
  ];
  return (
    <article className={s.page}>
      <header className={s.spread + " " + s.artLead}>
        <div>
          <p className={s.eyebrow}>{es ? "Para tu tienda" : "For retailers"}</p>
          <h1>{es ? <>Velos de encaje <em>al mayoreo</em></> : <>Wholesale <em>lace veils</em></>}</h1>
          <p className={s.lead}>
            {es
              ? "Seleccionamos el encaje en Bali y hacemos los acabados a mano en Guadalajara, México. Nuestro programa de mayoreo está abierto a boutiques de novias, tiendas de artículos religiosos y tiendas en línea."
              : "We select lace in Bali and finish each veil by hand in Guadalajara, México. Our wholesale program welcomes bridal boutiques, church shops and online retailers."}
          </p>
          <div className={s.actions}>
            <Link href="/contact?subject=wholesale" className="studio-button">
              {es ? "Solicitar el catálogo" : "Request a line sheet"}
            </Link>
            <Link href="/shop" className={s.link}>{es ? "Ver la colección" : "Browse the collection"}</Link>
          </div>
        </div>
        <Artwork name="stitching" es={es} preload caption={es ? "Las últimas puntadas" : "The finishing stitches"} />
      </header>

      <section className={s.columns + " " + s.ruled}>
        <div>
          <p className={s.eyebrow}>{es ? "Pedidos al mayoreo" : "Wholesale orders"}</p>
          <h2>{es ? <>Cómo elegir velos <em>para tu tienda</em></> : <>Choosing veils <em>for your shop</em></>}</h2>
        </div>
        <div className={s.list}>
          {questions.map(({ title, text }) => (
            <section key={title}>
              <h3>{title}</h3>
              <p className={s.copy}>{text}</p>
            </section>
          ))}
        </div>
      </section>

      <section className={s.centered + " " + s.ruled}>
        <h2>{es ? <>Mínimos de compra y <em>tiempos de entrega</em></> : <>Minimums and <em>lead times</em></>}</h2>
        <p className={s.lead}>
          {es
            ? "Envíanos el nombre de tu tienda, la ciudad o el sitio web, los modelos y cantidades que te interesan y la fecha en que te gustaría recibirlos. Te compartiremos el catálogo y confirmaremos los mínimos de compra y los tiempos de entrega."
            : "Send us your store name, city or website, the styles and quantities you’re considering, and when you’d like them to arrive. We’ll share our line sheet and confirm order minimums and timing."}
        </p>
        <div className={s.actions}>
          <Link href="/contact?subject=wholesale" className="studio-button">
            {es ? "Preguntar por el mayoreo" : "Start a wholesale inquiry"}
          </Link>
        </div>
      </section>
    </article>
  );
}
