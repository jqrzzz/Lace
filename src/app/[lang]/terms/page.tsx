import Link from "@/components/StoreLink";
import { getLocale, type LocaleParams } from "@/lib/i18n";
import { SUPPORT_EMAIL } from "@/app/api/contact/message";
import { pageMetadata } from "@/lib/seo";
import styles from "../faq/Care.module.css";
import info from "../Information.module.css";

type Props = { params: LocaleParams };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return pageMetadata(
    "/terms",
    es ? "Términos de servicio" : "Terms of service",
    es
      ? "Consulta las condiciones de compra de Lace by La Luz sobre pedidos, preventas, precios, pagos, envíos en Estados Unidos, donaciones y uso de imágenes."
      : "Read the Lace by La Luz terms for veil orders and pre-orders, prices, payments, US shipping, matched gifts and the use of our photographs and designs.",
    undefined, lang,
  );
}

export default async function TermsOfServicePage({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return (
    <article className={styles.spread}>
      <header className={styles.index}>
        <p className={styles.eyebrow}>Lace by La Luz</p>
        <h1>{es ? <>Términos de <em>servicio</em></> : <>Terms of <em>service</em></>}</h1>
        <p className={styles.lead}>
          {es
            ? "Estas condiciones se aplican cuando visitas nuestro sitio o compras un velo en el taller."
            : "The terms that apply when you visit our site or order a veil from the studio."}
        </p>
        <nav className={styles.topics} aria-label={es ? "Temas de los términos de servicio" : "Terms topics"}>
          <a href="#pre-orders">{es ? "Preventas" : "Pre-orders"}</a>
          <a href="#shipping">{es ? "Envíos" : "Shipping"}</a>
          <a href="#giving">{es ? "Velos donados" : "Matched gifts"}</a>
          <a href="#content">{es ? "Uso de contenido" : "Use of our work"}</a>
        </nav>
        <p className={styles.note}><Link href="/privacy">{es ? "Política de privacidad" : "Privacy policy"}</Link></p>
      </header>
      <div className={info.copy}>
        <section id="acceptance">
          <h2>{es ? "Aceptación de los términos" : "Acceptance of terms"}</h2>
          <p>
            {es
              ? <>
                Al navegar o comprar en Lace by La Luz, aceptas estos términos. Si tienes dudas,{" "}
                <Link href="/contact">escríbenos</Link> antes de hacer tu pedido.
              </>
              : <>
                By browsing or purchasing from Lace by La Luz, you agree to these terms. If you have questions,
                please <Link href="/contact">contact us</Link> before placing an order.
              </>}
          </p>
        </section>

        <section id="products">
          <h2>{es ? "Descripción de los productos" : "Product descriptions"}</h2>
          <p>
            {es
              ? <>
                Procuramos describir y fotografiar cada velo con precisión. Al trabajar el encaje de Bali
                a mano, pueden presentarse pequeñas variaciones de color, dibujo y textura. Estas diferencias
                naturales no se consideran defectos.
              </>
              : <>
                We do our best to describe and photograph every veil accurately. Handcrafting each veil
                from Bali lace naturally produces slight variations in color, pattern and texture. These
                small differences do not qualify as defects.
              </>}
          </p>
        </section>

        <section id="pricing">
          <h2>{es ? "Precios" : "Pricing"}</h2>
          <p>
            {es
              ? <>
                Todos los precios están en dólares estadounidenses e incluyen el costo de tu velo y el
                del velo que regalamos a través de nuestro <Link href="/mission">programa de donaciones</Link>.
                Los cambios de precio no afectan los pedidos que ya se hayan realizado y confirmado.
              </>
              : <>
                All prices are in US dollars and include the cost of your veil and the matching veil we
                give through our <Link href="/mission">giving program</Link>. Price changes will not affect
                orders that have already been placed and confirmed.
              </>}
          </p>
        </section>

        <section id="pre-orders">
          <h2>{es ? "Preventas" : "Pre-orders"}</h2>
          <p>
            {es
              ? <>
                En ocasiones ofrecemos en preventa modelos nuevos o que volverán a estar disponibles.
                El pago se procesa al momento de la compra. Te enviaremos el velo en cuanto esté listo
                y te mantendremos al tanto de las fechas por correo electrónico. La misma <Link href="/returns">política
                de devoluciones</Link> se aplica a las compras en preventa y a los pedidos regulares.
              </>
              : <>
                We occasionally offer pre-orders for upcoming styles or restocks. We process payment at
                the time of purchase and ship your veil as soon as it’s ready. We’ll keep you updated
                on timing by email. The same <Link href="/returns">return policy</Link> applies to pre-orders
                and regular orders.
              </>}
          </p>
        </section>

        <section id="payment">
          <h2>{es ? "Pago" : "Payment"}</h2>
          <p>
            {es
              ? <>
                Aceptamos las principales tarjetas de crédito y débito. Stripe procesa todos los pagos
                de forma segura. No almacenamos los datos de tu tarjeta. Al hacer un pedido, confirmas
                que tienes autorización para usar el método de pago elegido.
              </>
              : <>
                We accept major credit and debit cards. Stripe processes all payments securely. We do
                not store your card details. By placing an order, you confirm that you are authorized
                to use the payment method provided.
              </>}
          </p>
        </section>

        <section id="shipping">
          <h2>{es ? "Envíos" : "Shipping"}</h2>
          <p>
            {es
              ? <>
                Solo hacemos envíos dentro de Estados Unidos. Con el servicio estándar, el pedido suele
                llegar de 5 a 7 días hábiles después de salir del taller. Cuando enviemos tu velo, recibirás un correo
                de confirmación con los datos de rastreo. No nos hacemos responsables de retrasos causados
                por la paquetería, el clima u otras circunstancias ajenas a nuestro control.
              </>
              : <>
                We ship within the United States only. Standard shipping typically takes 5–7 business
                days from the date your order is fulfilled. Once your veil ships, you’ll receive a confirmation
                email with tracking information. We are not responsible for delays caused by the shipping
                carrier, weather or other circumstances beyond our control.
              </>}
          </p>
          <p>
            <Link href="/faq#shipping">
              {es ? "Costos de envío y preguntas sobre pedidos" : "Shipping rates and order questions"}
            </Link>
          </p>
        </section>

        <section id="giving">
          <h2>{es ? "Velos donados" : "Matched gifts"}</h2>
          <p>
            {es
              ? <>
                Por cada velo que compras, cubres el costo de otro para una hermana que lo necesita. Reunimos
                los velos donados y los enviamos periódicamente a las iglesias con las que colaboramos
                en distintos países. No podemos garantizar una destinataria, un destino ni una fecha de
                entrega específicos para el velo donado. En las noticias de nuestra misión te contaremos
                adónde llegan los velos.
              </>
              : <>
                Each veil purchased funds a matching veil for a woman in need at a sister church. We group
                donated veils into shipments and send them periodically to partner churches around the
                world. We cannot guarantee a specific recipient, destination or delivery timeline for
                a gifted veil. Our mission updates will keep you informed about where donated veils are
                going.
              </>}
          </p>
        </section>

        <section id="content">
          <h2>{es ? "Propiedad intelectual" : "Intellectual property"}</h2>
          <p>
            {es
              ? <>
                Todo el contenido de este sitio, incluidas las fotografías, los nombres de los productos,
                los logotipos, los textos y el diseño, pertenece a Lace by La Luz. Puedes compartir nuestro
                contenido en redes sociales si nos das el crédito correspondiente. En los demás casos,
                solicita nuestra autorización por escrito antes de reproducirlo, distribuirlo o usarlo
                con fines comerciales.
              </>
              : <>
                All content on this site, including photography, product names, logos, copy and design,
                belongs to Lace by La Luz. You may share our content on social media with proper credit.
                Otherwise, please obtain our written permission before reproducing, distributing or using
                it for commercial purposes.
              </>}
          </p>
        </section>

        <section id="liability">
          <h2>{es ? "Limitación de responsabilidad" : "Limitation of liability"}</h2>
          <p>
            {es
              ? <>
                Lace by La Luz ofrece este sitio y sus productos «tal cual». No nos hacemos responsables
                de daños indirectos, incidentales o consecuentes derivados del uso de nuestro sitio o
                de nuestros productos. Nuestra responsabilidad total por cualquier reclamación relacionada
                con una compra no excederá el importe que pagaste por ese pedido.
              </>
              : <>
                Lace by La Luz provides this site and our products “as is.” We cannot be held liable for
                indirect, incidental or consequential damages arising from your use of our site or products.
                Our total liability for any claim related to a purchase will not exceed the amount you
                paid for that order.
              </>}
          </p>
        </section>

        <section id="changes">
          <h2>{es ? "Cambios a estos términos" : "Changes to these terms"}</h2>
          <p>
            {es
              ? <>
                Podemos modificar estos términos de vez en cuando. Cuando lo hagamos, actualizaremos la
                fecha al final de esta página. Si sigues usando el sitio después de que publiquemos los
                cambios, aceptas los términos actualizados.
              </>
              : <>
                We may update these terms from time to time. When we do, we’ll revise the date at the
                bottom of this page. Continued use of the site after changes are posted means you accept
                the updated terms.
              </>}
          </p>
        </section>

        <section id="contact">
          <h2>{es ? "Dudas sobre estos términos" : "Questions about these terms"}</h2>
          <p>
            {es
              ? <>Escribe al taller a <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</>
              : <>Email the studio at <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</>}
          </p>
        </section>
        <p className={styles.note}>
          {es ? "Última actualización" : "Last updated"}{" "}
          <time dateTime="2026-04">{es ? "abril de 2026" : "April 2026"}</time>
        </p>
      </div>
    </article>
  );
}
