"use client";

import { useState, type FormEvent } from "react";
import Link from "@/components/StoreLink";
import LanguageLink from "./LanguageLink";
import { useLocale } from "@/components/LocaleProvider";
import { unprefix } from "@/lib/i18n";
import Image from "next/image";
import { usePathname } from "next/navigation";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { track } from "@/lib/analytics";
import styles from "./Footer.module.css";

const sections = [
  ["Collections", "Colecciones", [
    ["Lookbook", "Catálogo", "/lookbook"], ["Gift dedications", "Dedicatorias", "/gift"],
    ["Shop chalinas", "Ver chalinas", "/shop"], ["Our collections", "Colecciones", "/#collections"],
    ["Design a chalina", "Diseña una chalina", "/design"], ["Find your veil", "Elige tu velo", "/shop#veil-guide"],
    ["Traveler Collection", "Colección Viajera", "/traveler"], ["My passport", "Mi pasaporte", "/traveler/passport"],
    ["Suggest a church", "Sugiere una iglesia", "/traveler/contribute"], ["Centennial", "Centenario", "/centennial"],
  ]],
  ["Our studio", "Nuestro taller", [
    ["The pendant", "El dije", "/#signature"], ["Our craft", "Nuestro oficio", "/craft"], ["Giving report", "Informe de entregas", "/impact"],
    ["Our story", "Nuestra historia", "/story"], ["Founder’s letter", "Carta de la fundadora", "/founder"],
    ["Buy one, give one", "Compra uno, regala otro", "/mission"], ["Giving journey", "El viaje de un velo", "/journey"],
    ["Journal", "Diario", "/journal"], ["Press", "Prensa", "/press"],
  ]],
  ["Customer care", "Atención al cliente", [
    ["Contact us", "Contáctanos", "/contact"], ["Shipping", "Envíos", "/faq#shipping"], ["Veil care", "Cuidado del velo", "/faq#care"],
    ["Returns & exchanges", "Cambios y devoluciones", "/returns"], ["All questions", "Preguntas frecuentes", "/faq"], ["Wholesale", "Mayoreo", "/wholesale"],
  ]],
] as const;
const social = [
  ["Instagram", "https://instagram.com/lacebylaluz"],
  ["TikTok", "https://tiktok.com/@lacebylaluz"],
  ["Facebook", "https://facebook.com/lacebylaluz"],
];

function Letters() {
  const path = unprefix(usePathname());
  const es = useLocale() === "es";
  const [status, setStatus] = useState<"idle" | "pending" | "success">("idle");
  const [error, setError] = useState("");

  async function subscribe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status !== "idle") return;
    const email = String(new FormData(event.currentTarget).get("footer-email") ?? "").trim();
    const source = /^\/journal\/[a-z0-9-]{1,80}$/.test(path) ? "journal:" + path.split("/")[2] : "footer";
    setError("");
    setStatus("pending");
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source }),
      });
      const result = await response.json();
      if (response.ok && result.success === true) {
        setStatus("success");
        track("newsletter_signup", { source });
        return;
      }
      setError(es ? "No pudimos guardar tu correo. Vuelve a intentarlo más tarde." : result.error || "We couldn’t save your email. Please try again.");
    } catch {
      setError(es ? "No pudimos confirmar tu suscripción. Vuelve a intentarlo más tarde." : "We couldn’t confirm your signup. Please try again later.");
    }
    setStatus("idle");
  }

  return (
    <section aria-labelledby="letters-title" className={styles.letters}>
      <div>
        <h2 id="letters-title">{es ? "Cartas de" : "Letters from"} <em>La Luz</em></h2>
        <p>{es ? "Nuevos velos, noticias del taller y la historia detrás de cada puntada." : "New veils, notes from the studio and the story behind each stitch."}</p>
      </div>
      {status === "success" ? <p role="status" className={styles.thanks}>{es ? "Gracias por suscribirte." : "Thank you. You’re on the list."}</p> : (
        <form method="post" onSubmit={subscribe} aria-label={es ? "Boletín" : "Newsletter"} aria-busy={status === "pending"}>
          <div className={styles.line}>
            <input name="footer-email" type="email" aria-label={es ? "Correo electrónico para el boletín" : "Email address for newsletter"}
              autoComplete="email" required maxLength={200} placeholder={es ? "Tu correo electrónico" : "Your email address"}
              readOnly={status === "pending"} aria-describedby={error ? "footer-newsletter-error" : undefined}
              onChange={() => setError("")} />
            <button disabled={status === "pending"}>{status === "pending" ? es ? "Enviando…" : "Joining…" : es ? "Suscríbete" : "Subscribe"}</button>
          </div>
          {error && <p className={styles.error} role="alert" id="footer-newsletter-error">{error}</p>}
        </form>
      )}
    </section>
  );
}

export default function Footer() {
  const es = useLocale() === "es";
  return (
    <footer className={styles.footer}>
      <div className="studio-width">
        <Letters />
        <div className={styles.columns}>
          <div className={styles.signature}>
            <Link href="/" aria-label={es ? "Lace by La Luz, inicio" : "Lace by La Luz home"}>
              <Image width={174} height={55} src="/brand/lace-by-la-luz-ivory.svg" alt="Lace by La Luz" unoptimized />
            </Link>
            <p>{es ? "Encaje de Bali, terminado a mano en Guadalajara." : "Bali lace, finished by hand in Guadalajara."}<br />{es ? "Por cada chalina, apartamos una para regalar." : "One veil set aside for every veil purchased."}</p>
            <a className={styles.email} href="mailto:hello@lacebylaluz.com">hello@lacebylaluz.com</a>
            <div className={styles.social}>
              {social.map(([label, url]) => <a key={url} href={url} target="_blank" rel="noopener noreferrer">{label}</a>)}
            </div>
          </div>
          {sections.map(([title, heading, links]) => (
            <nav key={title} aria-label={es ? heading : title}>
              <h3>{es ? heading : title}</h3>
              <ul>{links.map(([label, spanish, href]) => <li key={href}><Link href={href}>{es ? spanish : label}</Link></li>)}</ul>
            </nav>
          ))}
        </div>
        <div className={styles.legal}>
          <p>© {new Date().getFullYear()} Lace by La Luz</p>
          <Link href="/privacy">{es ? "Privacidad" : "Privacy"}</Link>
          <Link href="/terms">{es ? "Términos" : "Terms"}</Link>
          <LanguageLink />
          <button className="replay-brand" onClick={() => { document.documentElement.dataset.intro = "replay"; }}>{es ? "Ver animación" : "Replay logo"}</button>
          <ThemeToggle />
        </div>
      </div>
    </footer>
  );
}
