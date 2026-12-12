import Link from "next/link";
import { privateMetadata } from "@/lib/seo";
import styles from "./faq/Care.module.css";
import info from "./Information.module.css";

export const metadata = privateMetadata("Page not found");

export default function NotFound() {
  return (
    <section className={styles.spread} aria-labelledby="missing-heading">
      <div className={info.recovery}>
        <p className={styles.eyebrow}>Error 404</p>
        <h1 id="missing-heading">Page <em>not found</em></h1>
        <p>This link may be out of date. You can find our current veils in the shop.</p>
        <div className={info.actions}>
          <Link href="/shop" className={styles.action}>Browse veils</Link>
          <Link href="/">Return home</Link>
        </div>
      </div>
    </section>
  );
}
