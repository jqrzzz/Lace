"use client";

import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import styles from "./faq/Care.module.css";
import info from "./Information.module.css";

export default function NotFound() {
  const es = useLocale() === "es";
  return (
    <section className={styles.spread} aria-labelledby="missing-heading">
      <title>{es ? "Página no encontrada | Lace by La Luz" : "Page not found | Lace by La Luz"}</title>
      <div className={info.recovery}>
        <p className={styles.eyebrow}>Error 404</p>
        <h1 id="missing-heading">{es ? <>Página <em>no encontrada</em></> : <>Page <em>not found</em></>}</h1>
        <p>{es ? "Este enlace podría estar desactualizado. Visita la tienda para ver los velos disponibles." : "This link may be out of date. You can find our current veils in the shop."}</p>
        <div className={info.actions}>
          <Link href="/shop" className={styles.action}>{es ? "Ver velos" : "Browse veils"}</Link>
          <Link href="/">{es ? "Volver al inicio" : "Return home"}</Link>
        </div>
      </div>
    </section>
  );
}
