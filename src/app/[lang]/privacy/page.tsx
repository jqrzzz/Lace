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
    "/privacy",
    es ? "Política de privacidad" : "Privacy policy",
    es
      ? "Conoce cómo Lace by La Luz protege tus datos al comprar un velo, guardar un diseño o enviar una propuesta privada, y cómo solicitar que eliminemos tus datos."
      : "Learn how Lace by La Luz handles orders, payments, saved Traveler designs and private contributions, and how to request deletion of your personal data.",
    undefined, lang,
  );
}

export default async function PrivacyPolicyPage({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return (
    <article className={styles.spread}>
      <header className={styles.index}>
        <p className={styles.eyebrow}>Lace by La Luz</p>
        <h1>{es ? <>Política de <em>privacidad</em></> : <>Privacy <em>policy</em></>}</h1>
        <p className={styles.lead}>
          {es
            ? "Cómo usamos tus datos cuando compras un velo, guardas un diseño o escribes al taller."
            : "How we use your information when you shop, save a design or write to the studio."}
        </p>
        <nav className={styles.topics} aria-label={es ? "Temas de privacidad" : "Privacy topics"}>
          <a href="#traveler">{es ? "Colección Viajera" : "Traveler Collection"}</a>
          <a href="#gifts">{es ? "Regalos" : "Gifts"}</a>
          <a href="#payments">{es ? "Pagos" : "Payments"}</a>
          <a href="#providers">{es ? "Proveedores" : "Service providers"}</a>
          <a href="#deletion">{es ? "Eliminar mis datos" : "Data deletion"}</a>
        </nav>
        <p className={styles.note}><Link href="/terms">{es ? "Términos de servicio" : "Terms of service"}</Link></p>
      </header>
      <div className={info.copy}>
        <section id="collection">
          <h2>{es ? "Qué datos recopilamos" : "What we collect"}</h2>
          <p>
            {es
              ? <>
                Cuando haces un pedido o creas una cuenta, recabamos tu nombre, correo electrónico y dirección
                de envío para entregarte el velo y mantenerte al tanto de tu pedido. Si nos escribes por
                correo o usas el formulario de contacto, conservamos la conversación para atender tus
                consultas.
              </>
              : <>
                When you place an order or create an account, we collect your name, email address and
                shipping address to deliver your veil and keep you updated. If you email us or use our
                contact form, we keep a record of the conversation to help answer your questions.
              </>}
          </p>
        </section>

        <section id="traveler">
          <h2>{es ? "Colección Viajera" : "Traveler Collection"}</h2>
          <p>
            {es
              ? <>
                Tu <Link href="/traveler/passport">pasaporte</Link> guarda tus diseños favoritos en este
                navegador. Para quitar un diseño, elimina su sello. Si borras los datos locales del sitio,
                se eliminan todos los diseños guardados.
              </>
              : <>
                Your <Link href="/traveler/passport">passport</Link> stores saved designs in this browser.
                Remove a stamp or clear local site data to delete it.
              </>}
          </p>
          <p>
            {es
              ? "La búsqueda de iglesias funciona en tu navegador y no solicita tu ubicación. La dirección del diseño incluye la iglesia o ciudad y el motivo que elegiste. Esos datos pueden aparecer en el historial del navegador y son visibles para quien reciba el enlace."
              : "The church finder searches in your browser without requesting your location. Your design URL includes the chosen church or city and motif. These selections may appear in your browser history and are visible to anyone you share the link with."}
          </p>
          <p>
            {es
              ? <>
                Cuando envías una <Link href="/traveler/contribute">propuesta</Link>, conservamos tus
                datos de contacto, el nombre y la ubicación de la iglesia que nos indicas y tu mensaje
                para revisarlo en privado y darle seguimiento. Te pediremos permiso por separado antes
                de publicar tu historia o usar tu diseño. Evita incluir datos personales de otras personas.
              </>
              : <>
                When you send a <Link href="/traveler/contribute">contribution</Link>, we keep your contact
                details, the church and location you share, and your note for private review and follow-up.
                We ask separately before publishing your story or using your design. Please leave out
                other people’s personal details.
              </>}
          </p>
        </section>

        <section id="gifts">
          <h2>{es ? "Dedicatorias y entregas a iglesias" : "Dedications and church deliveries"}</h2>
          <p>
            {es
              ? "La inscripción que pruebas en la chalina y tu tarjeta imprimible se crean en el navegador. Si añades la dedicatoria al carrito, el texto queda guardado en este dispositivo y se envía con tu pedido al pagar. Puedes quitarlo del carrito antes de pagar."
              : "Your custom lettering and printable card are created in your browser. If you apply the dedication to your cart, the text is saved on this device and sent with your order at checkout. You can remove it from the cart before checking out."}
          </p>
          <p>
            {es
              ? "Cuando solicitas velos para una iglesia, conservamos tus datos de contacto, la iglesia, su ciudad y país, la cantidad solicitada y tu mensaje para revisar la solicitud y responderte en privado. Omite los nombres y domicilios de las personas que recibirían los velos."
              : "When you request veils for a church, we keep your contact details, the church, city, country, requested quantity and message for private review and follow-up. Please leave out individual recipients’ names and addresses."}
          </p>
          <p>
            {es
              ? "El informe público muestra las entregas autorizadas por ciudad, fecha y cantidad. Pedimos permiso por separado antes de compartir un testimonio. Si deseas retirar el permiso, escríbenos."
              : "The public report shows approved deliveries by city, date and quantity. We ask separately before sharing a community story. Contact us to withdraw permission."}
          </p>
        </section>

        <section id="payments">
          <h2>{es ? "Datos de pago" : "Payment information"}</h2>
          <p>
            {es
              ? <>
                Stripe procesa todos los pagos. El número de tu tarjeta, la fecha de vencimiento y el
                código de seguridad se envían directamente a Stripe. Nunca vemos, manejamos ni almacenamos
                esos datos en nuestros servidores. Stripe cumple con el Estándar de Seguridad de Datos
                de la Industria de Tarjetas de Pago (PCI DSS). Consulta la <a href="https://stripe.com/privacy">política
                de privacidad de Stripe</a> para conocer los detalles.
              </>
              : <>
                Stripe processes all payments. Your card number, expiration date and security code go
                directly to Stripe. We never see, handle or store those details on our servers. Stripe
                complies with the Payment Card Industry Data Security Standard (PCI DSS). Read <a href="https://stripe.com/privacy">Stripe’s
                privacy policy</a> for details.
              </>}
          </p>
        </section>

        <section id="use">
          <h2>{es ? "Cómo usamos tus datos" : "How we use your information"}</h2>
          <p>
            {es
              ? <>
                Usamos tus datos para preparar y entregar tu pedido, enviarte la confirmación de envío
                y responder tus preguntas. Si te suscribes a nuestro boletín, de vez en cuando te enviaremos
                novedades sobre velos, historias de nuestra misión y ofertas especiales. Puedes cancelar
                tu suscripción en cualquier momento con un clic.
              </>
              : <>
                We use your information to fulfill your order, send shipping confirmations and answer
                your questions. If you sign up for our newsletter, we’ll send occasional updates about
                new veils, mission stories and special offers. You can unsubscribe at any time with one
                click.
              </>}
          </p>
        </section>

        <section id="cookies">
          <h2>{es ? "Almacenamiento en el navegador, cookies y estadísticas" : "Browser storage, cookies and analytics"}</h2>
          <p>
            {es
              ? <>
                Usamos el almacenamiento del navegador y las cookies para que funcione tu carrito y para
                recordar tus preferencias. Cuando está activo, Google Analytics nos ayuda a entender cómo
                llegan las personas al sitio, qué páginas visitan y qué funciones usan al comprar. Usamos
                informes con datos agrupados para mejorar el sitio sin identificar a cada cliente.
              </>
              : <>
                We use browser storage and cookies to keep your shopping bag working and remember your
                preferences. When enabled, Google Analytics helps us understand how visitors find the
                site, which pages they visit and which shopping features they use. We use aggregate reports
                to improve the site without identifying individual shoppers.
              </>}
          </p>
        </section>

        <section id="providers">
          <h2>{es ? "Proveedores de servicios" : "Service providers"}</h2>
          <p>
            {es
              ? <>
                Nunca vendemos, rentamos ni intercambiamos tus datos personales. Trabajamos con proveedores
                de alojamiento web, almacenamiento, correo electrónico, pagos y envíos.
              </>
              : <>
                We never sell, rent or trade your personal information. We work with service providers
                for site hosting, storage, email delivery, payments and shipping.
              </>}
          </p>
          <p>
            {es
              ? <>
                Si consultas por separado nuestra API de atención al cliente y la asistencia con inteligencia
                artificial está activa, OpenAI o Anthropic pueden procesar tu pregunta y tus mensajes
                recientes. Evita incluir datos personales o historias privadas en esas consultas.
              </>
              : <>
                If you use our separate concierge API, OpenAI or Anthropic may process your question and
                recent messages when AI assistance is enabled. Please keep personal details and private
                stories out of these requests.
              </>}
          </p>
          <p>
            {es
              ? <>
                Nuestro equipo puede usar inteligencia artificial en un espacio privado para revisar pedidos
                o preparar respuestas a consultas generales. Las herramientas que usa el asistente para
                revisar el correo excluyen las propuestas de la Colección Viajera y las solicitudes de velos para iglesias.
              </>
              : <>
                Our team may use AI in a private workspace to review order details or draft replies to
                general support requests. We exclude Traveler submissions and church veil requests from the assistant’s inbox tools.
              </>}
          </p>
        </section>

        <section id="deletion">
          <h2>{es ? "Conservación y eliminación de datos" : "Data retention and deletion"}</h2>
          <p>
            {es
              ? <>
                Conservamos los datos de tus pedidos durante el tiempo necesario para prestarte el servicio
                y cumplir con nuestras obligaciones legales, incluidas las fiscales y contables. Para
                solicitar que eliminemos tus datos personales, escribe a <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
                Atenderemos tu solicitud en un plazo de 30 días.
              </>
              : <>
                We keep order information as long as needed to fulfill our service to you and meet legal
                obligations, including tax and accounting requirements. To request deletion of your personal
                data, email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>. We’ll handle your
                request within 30 days.
              </>}
          </p>
        </section>

        <section id="security">
          <h2>{es ? "Protección de tus datos" : "Protecting your information"}</h2>
          <p>
            {es
              ? <>
                Tomamos medidas razonables para proteger tus datos personales contra el acceso no autorizado,
                la pérdida o el uso indebido. Nuestro sitio cifra la información que se transmite entre
                tu navegador y nuestros servidores.
              </>
              : <>
                We take reasonable measures to protect your personal information from unauthorized access,
                loss or misuse. Our site uses encryption to protect data transmitted between your browser
                and our servers.
              </>}
          </p>
        </section>

        <section id="changes">
          <h2>{es ? "Cambios a esta política" : "Changes to this policy"}</h2>
          <p>
            {es
              ? <>
                Publicaremos los cambios en esta página y actualizaremos la fecha al final del documento.
                Si los cambios son importantes, te avisaremos por correo electrónico.
              </>
              : <>
                We’ll post changes on this page and update the date below. For significant changes, we’ll
                let you know by email.
              </>}
          </p>
        </section>

        <section id="contact">
          <h2>{es ? "Dudas sobre privacidad" : "Privacy questions"}</h2>
          <p>
            {es
              ? <>
                Si tienes preguntas sobre el uso de tus datos, escríbenos a <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
              </>
              : <>
                If you have questions about how we handle your information, please email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
              </>}
          </p>
        </section>
        <p className={styles.note}>
          {es ? "Última actualización" : "Last updated"}{" "}
          <time dateTime="2026-12">{es ? "diciembre de 2026" : "December 2026"}</time>
        </p>
      </div>
    </article>
  );
}
