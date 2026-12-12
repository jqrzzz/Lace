import Link from "@/components/StoreLink";
import { getLocale, type LocaleParams } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import Artwork from "../story/Artwork";
import s from "../story/Editorial.module.css";
import a from "../story/Album.module.css";

type Props = { params: LocaleParams };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return pageMetadata(
    "/mission",
    es ? "Un velo para ti y otro para una hermana" : "Our Buy One, Give One Mission",
    es
      ? "Por cada velo que compras en Lace by La Luz, apartamos otro para una hermana. Conoce cómo preparamos y entregamos los velos a través de las congregaciones."
      : "For every church veil you buy, Lace by La Luz sets one aside for another woman. Learn how we prepare and share donated veils through church communities.",
    undefined, lang,
  );
}

export default async function MissionPage({ params }: Props) {
  const es = (await getLocale(params)) === "es";
  const steps = [
    {
      title: es ? "Tu pedido" : "Your order",
      text: es
        ? "Cuando se confirma tu pago, registramos un velo para regalar por cada uno de tu pedido. No necesitas hacer nada más al comprar."
        : "Once payment is confirmed, we record one gift for each veil in your order. There’s no extra step at checkout.",
    },
    {
      title: es ? "Un envío aparte" : "A separate shipment",
      text: es
        ? "Tu pedido se envía a la dirección que nos diste. Reunimos los velos donados de varios pedidos y buscamos una congregación para cada envío."
        : "We send your order to your shipping address. We group the donated veils from several orders and match each shipment with a congregation.",
    },
    {
      title: es ? "En la iglesia" : "At the church",
      text: es
        ? "Enviamos los velos a la iglesia, donde los encargados nos ayudan a identificar a las hermanas que los necesitan. Mantenemos sus nombres en privado."
        : "We send the veils to the church, where local leaders help identify the women who need them. We keep the names of recipients private.",
    },
  ];

  return (
    <article className={a.album}>
      <header className={a.giftCover}>
        <div className={a.intro}>
          <p className={a.overline}>{es ? "Nuestra misión" : "Our mission"}</p>
          <h1>{es ? <>Una para ti. <em>Otra para una hermana.</em></> : <>One for you. <em>One for a sister.</em></>}</h1>
          <p>
            {es
              ? "Por cada chalina que eliges, apartamos otra para una hermana que la necesita. Su congregación nos ayuda a entregársela."
              : "For every chalina you choose, we set another aside for a sister who needs one. Her congregation helps us put it in her hands."}
          </p>
          <div className={s.actions}>
            <Link href="/shop" className="studio-button">{es ? "Ver velos" : "Shop veils"}</Link>
            <a href="#giving" className={s.link}>{es ? "Cómo funciona" : "How giving works"}</a>
          </div>
        </div>
        <Artwork name="giving" es={es} preload caption={es ? "Un par de velos" : "A pair of veils"} />
      </header>

      <div className={s.page}>
        <section id="giving" className={a.process}>
          <div>
            <p className={a.overline}>{es ? "Por cada velo, un regalo" : "Buy one, give one"}</p>
            <h2>{es ? <>Cómo llega tu regalo <em>a sus manos</em></> : <>How your gift <em>reaches her</em></>}</h2>
            <div className={s.actions}>
              <Link href="/impact" className={s.link}>{es ? "Informe de entregas" : "Giving report"}</Link>
              <Link href="/journey" className={s.link}>{es ? "Explora el mapa ilustrativo" : "Explore the example map"}</Link>
            </div>
          </div>
          <ol className={a.sequence}>
            {steps.map(({ title, text }) => (
              <li key={title}>
                <h3>{title}</h3>
                <p className={s.copy}>{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={a.request}>
          <Artwork name="walk" es={es} caption={es ? "Camino a la iglesia" : "On the way to church"} />
          <div>
            <h2>{es ? <>¿Conoces una iglesia <em>a la que podamos ayudar?</em></> : <>Know a church <em>we could help?</em></>}</h2>
            <p className={s.lead}>
              {es
                ? "Cuéntanos en qué ciudad se reúne la congregación y cuántos velos necesita. Por favor, omite los nombres de las hermanas que recibirían los velos."
                : "Tell us which city the congregation meets in and how many veils it needs. Please leave individual recipients’ names out of your message."}
            </p>
            <div className={s.actions}>
              <Link href="/contact?subject=church" className="studio-button">{es ? "Solicitar velos" : "Request veils"}</Link>
              <Link href="/contact?subject=mission" className={s.link}>
                {es ? "Escríbenos sobre donaciones" : "Contact us about giving"}
              </Link>
              <Link href="/story" className={s.link}>{es ? "Nuestra historia familiar" : "Our family story"}</Link>
            </div>
          </div>
        </section>
      </div>
    </article>
  );
}
