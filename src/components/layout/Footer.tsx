"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { track } from "@/lib/analytics";
import styles from "./Footer.module.css";

const sections = [
  ["Collections", [
    ["Shop all veils", "/shop"], ["Find your veil", "/shop#veil-guide"],
    ["Traveler Collection", "/traveler"], ["My passport", "/traveler/passport"],
    ["Suggest a church", "/traveler/contribute"], ["Centennial", "/centennial"],
  ]],
  ["Our studio", [
    ["Our story", "/story"], ["Founder’s letter", "/founder"],
    ["Buy one, give one", "/mission"], ["Giving journey", "/journey"],
    ["Journal", "/journal"], ["Press", "/press"],
  ]],
  ["Customer care", [
    ["Contact us", "/contact"], ["Shipping", "/faq#shipping"], ["Veil care", "/faq#care"],
    ["Returns & exchanges", "/returns"], ["All questions", "/faq"], ["Wholesale", "/wholesale"],
  ]],
] as const;
const social = [
  ["Instagram", "https://instagram.com/lacebylaluz"],
  ["TikTok", "https://tiktok.com/@lacebylaluz"],
  ["Facebook", "https://facebook.com/lacebylaluz"],
];

function Letters() {
  const path = usePathname();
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
      setError(result.error || "We couldn’t save your email. Please try again.");
    } catch {
      setError("We couldn’t confirm your signup. Please try again later.");
    }
    setStatus("idle");
  }

  return (
    <section aria-labelledby="letters-title" className={styles.letters}>
      <div>
        <h2 id="letters-title">Letters from <em>La Luz</em></h2>
        <p>New veils, notes from the studio and the story behind each stitch.</p>
      </div>
      {status === "success" ? <p role="status" className={styles.thanks}>Thank you. You’re on the list.</p> : (
        <form method="post" onSubmit={subscribe} aria-label="Newsletter" aria-busy={status === "pending"}>
          <div className={styles.line}>
            <input name="footer-email" type="email" aria-label="Email address for newsletter"
              autoComplete="email" required maxLength={200} placeholder="Your email address"
              readOnly={status === "pending"} aria-describedby={error ? "footer-newsletter-error" : undefined}
              onChange={() => setError("")} />
            <button disabled={status === "pending"}>{status === "pending" ? "Joining…" : "Subscribe"}</button>
          </div>
          {error && <p className={styles.error} role="alert" id="footer-newsletter-error">{error}</p>}
        </form>
      )}
    </section>
  );
}

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className="studio-width">
        <Letters />
        <div className={styles.columns}>
          <div className={styles.signature}>
            <Link href="/" aria-label="Lace by La Luz home">
              <Image width={174} height={55} src="/brand/lace-by-la-luz-ivory.svg" alt="Lace by La Luz" unoptimized />
            </Link>
            <p>Bali lace, finished by hand in Guadalajara.<br />One veil given for every veil purchased.</p>
            <a className={styles.email} href="mailto:hello@lacebylaluz.com">hello@lacebylaluz.com</a>
            <div className={styles.social}>
              {social.map(([label, url]) => <a key={url} href={url} target="_blank" rel="noopener noreferrer">{label}</a>)}
            </div>
          </div>
          {sections.map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <h3>{title}</h3>
              <ul>{links.map(([label, href]) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
            </nav>
          ))}
        </div>
        <div className={styles.legal}>
          <p>© {new Date().getFullYear()} Lace by La Luz</p>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <button className="replay-brand" onClick={() => { document.documentElement.dataset.intro = "replay"; }}>Replay logo</button>
          <ThemeToggle />
        </div>
      </div>
    </footer>
  );
}
