"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import { useAuth } from "@/lib/auth";
import { returnPath } from "./return-path";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginInner />
    </Suspense>
  );
}

function LoginInner() {
  const lang = useLocale();
  const es = lang === "es";
  const router = useRouter();
  const { signInWithMagicLink, configured, user } = useAuth();
  const params = useSearchParams();
  const destination = returnPath(params?.get("next") ?? null, lang);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) router.replace(destination);
  }, [user, destination, router]);

  if (user) {
    return (
      <p role="status" className="py-32 text-center text-warm-gray">
        {es ? "Iniciando sesión…" : "Welcoming you in…"}
      </p>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const result = await signInWithMagicLink(email, { redirectTo: destination });
      if (result.error) {
        if (!es) setError(result.error);
        else if (/rate limit|security purposes|too many/i.test(result.error)) {
          setError("Espera un momento antes de solicitar otro enlace.");
        } else {
          setError("No pudimos enviar el enlace. Revisa tu correo electrónico y vuelve a intentarlo.");
        }
      } else {
        setSent(true);
      }
    } catch {
      setError(es
        ? "No pudimos enviar el enlace. Revisa tu conexión y vuelve a intentarlo."
        : "We couldn’t send the link. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto max-w-md px-6 py-16 text-ink sm:py-24">
      <p className="studio-kicker justify-center">{es ? "Mi cuenta" : "Account"}</p>
      <h1 className="mt-4 text-center font-heading text-4xl text-balance sm:text-5xl">
        {sent
          ? (es ? "Revisa tu correo" : "Check Your Email")
          : (es ? "Inicia sesión con tu correo" : "Sign In with Email")}
      </h1>

      {sent ? (
        <div className="mt-6 text-center">
          <p role="status" className="leading-relaxed text-warm-gray">
            {es ? "Enviamos un enlace a " : "We sent a sign-in link to "}
            <strong className="font-medium wrap-anywhere text-ink">{email}</strong>.
            {es ? " Ábrelo para iniciar sesión." : " Open the link in your email to sign in."}
          </p>
          <button
            onClick={() => { setSent(false); setEmail(""); }}
            className="studio-link mt-4 underline underline-offset-4"
          >
            {es ? "Usar otro correo" : "Use a different email"}
          </button>
        </div>
      ) : (
        <>
          <p className="mt-4 text-center leading-relaxed text-warm-gray">
            {configured
              ? (es
                ? "Escribe el correo que usaste al comprar. Te enviaremos un enlace para consultar tus pedidos sin contraseña."
                : "Use the email you used at checkout. We’ll send you a link to view your orders without a password.")
              : (es
                ? "Por el momento no puedes iniciar sesión. Puedes seguir explorando la tienda."
                : "Sign-in is unavailable right now. You can still browse the shop.")}
          </p>
          <form method="post" onSubmit={handleSubmit} className="mt-8 border-t border-border pt-7">
            <label htmlFor="login-email" className="mb-2 block text-sm font-medium">
              {es ? "Correo electrónico" : "Email Address"}
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              readOnly={loading}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-describedby={error ? "login-error" : undefined}
              placeholder={es ? "tu@correo.com" : "your@email.com"}
              className="w-full border border-warm-gray/60 bg-ivory px-4 py-3 text-base placeholder:text-warm-gray focus:border-burgundy"
            />
            {error && (
              <p role="alert" id="login-error" className="mt-3 text-sm text-burgundy">{error}</p>
            )}
            <button
              type="submit"
              disabled={loading || !configured}
              className="studio-button mt-5 w-full disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? (es ? "Enviando…" : "Sending…")
                : (es ? "Enviar enlace de acceso" : "Send Magic Link")}
            </button>
          </form>
          <p className="mt-5 text-center text-sm leading-relaxed text-warm-gray">
            {es ? "Al iniciar sesión, aceptas nuestros " : "By signing in, you agree to our "}
            <Link href="/terms" className="underline underline-offset-4 hover:text-burgundy">
              {es ? "Términos y condiciones" : "Terms"}
            </Link>
            {es ? " y nuestro " : " and "}
            <Link href="/privacy" className="underline underline-offset-4 hover:text-burgundy">
              {es ? "Aviso de privacidad" : "Privacy Policy"}
            </Link>.
          </p>
        </>
      )}

      <div className="mt-6 text-center">
        <Link href="/shop" className="studio-link underline underline-offset-4">
          {es ? "Seguir comprando" : "Continue shopping"}
        </Link>
      </div>
    </section>
  );
}
