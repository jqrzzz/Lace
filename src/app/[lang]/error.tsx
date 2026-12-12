"use client";

import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import { useEffect } from "react";
import styles from "./faq/Care.module.css";
import info from "./Information.module.css";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const es = useLocale() === "es";
  useEffect(() => {
    console.error("[app/error]", error);
  }, [error]);

  return (
    <section className={styles.spread} aria-labelledby="error-heading">
      <div className={info.recovery}>
        <p className={styles.eyebrow}>Lace by La Luz</p>
        <h1 id="error-heading">{es ? <>No se pudo cargar <em>la página</em></> : <>This page couldn’t <em>load</em></>}</h1>
        <p>
          {es ? <>Vuelve a intentarlo. Si el problema persiste, <Link href="/contact">escríbenos</Link>
            {error.digest ? " e incluye la siguiente referencia." : "."}</> :
            <>Please try again. If the problem continues, <Link href="/contact">contact the studio</Link>
              {error.digest ? " and include the reference below." : "."}</>}
        </p>
        {error.digest && <p className={info.reference}>{es ? "Referencia" : "Reference"} <code>{error.digest}</code></p>}
        <div className={info.actions}>
          <button type="button" className={styles.action} onClick={reset}>{es ? "Volver a intentar" : "Try again"}</button>
          <Link href="/">{es ? "Volver al inicio" : "Return home"}</Link>
        </div>
      </div>
    </section>
  );
}
