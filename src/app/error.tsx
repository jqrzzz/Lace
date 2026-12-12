"use client";

import Link from "next/link";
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
  useEffect(() => {
    console.error("[app/error]", error);
  }, [error]);

  return (
    <section className={styles.spread} aria-labelledby="error-heading">
      <div className={info.recovery}>
        <p className={styles.eyebrow}>Lace by La Luz</p>
        <h1 id="error-heading">This page couldn’t <em>load</em></h1>
        <p>
          Please try again. If the problem continues, <Link href="/contact">contact the studio</Link>
          {error.digest ? " and include the reference below." : "."}
        </p>
        {error.digest && <p className={info.reference}>Reference <code>{error.digest}</code></p>}
        <div className={info.actions}>
          <button type="button" className={styles.action} onClick={reset}>Try again</button>
          <Link href="/">Return home</Link>
        </div>
      </div>
    </section>
  );
}
