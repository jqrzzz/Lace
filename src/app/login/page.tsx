"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/auth";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginInner />
    </Suspense>
  );
}

function LoginInner() {
  const router = useRouter();
  const { signInWithMagicLink, configured, user } = useAuth();
  const params = useSearchParams();
  const next = params?.get("next") || null;
  // Internal-path only: must start with "/" but not "//" (protocol-relative
  // URLs would otherwise redirect to evil.com via //evil.com).
  const safeNext =
    next && next.startsWith("/") && !next.startsWith("//") ? next : null;
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Already signed in? Route them to where they were trying to go (or
  // /account by default) without making them tap a button.
  useEffect(() => {
    if (!user) return;
    const destination = safeNext ?? "/account";
    router.replace(destination);
  }, [user, safeNext, router]);

  if (user) {
    return <p role="status" className="py-32 text-center text-warm-gray">Welcoming you in…</p>;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const result = await signInWithMagicLink(email, {
      redirectTo: safeNext ?? undefined,
    });
    setLoading(false);
    if (result.error) {
      setError(result.error);
    } else {
      setSent(true);
    }
  };

  return (
    <section className="mx-auto max-w-md px-6 py-16 text-ink sm:py-24">
      <p className="studio-kicker justify-center">Account</p>
      <h1 className="mt-4 text-center font-heading text-4xl sm:text-5xl">
        {sent ? "Check Your Email" : "Sign In with Email"}
      </h1>

      {sent ? (
        <div className="mt-6 text-center">
          <p role="status" className="leading-relaxed text-warm-gray">
            We sent a sign-in link to <strong className="font-medium wrap-anywhere text-ink">{email}</strong>.
            Open the link in your email to sign in.
          </p>
          <button
            onClick={() => { setSent(false); setEmail(""); }}
            className="studio-link mt-4 underline underline-offset-4"
          >
            Use a different email
          </button>
        </div>
      ) : (
        <>
          <p className="mt-4 text-center leading-relaxed text-warm-gray">
            {configured
              ? "Use the email you used at checkout. We’ll send you a link to view your orders without a password."
              : "Sign-in is unavailable right now. You can still browse the shop."}
          </p>
          <form method="post" onSubmit={handleSubmit} className="mt-8 border-t border-border pt-7">
            <label htmlFor="login-email" className="mb-2 block text-sm font-medium">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-describedby={error ? "login-error" : undefined}
              placeholder="your@email.com"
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
              {loading ? "Sending…" : "Send Magic Link"}
            </button>
          </form>
          <p className="mt-5 text-center text-sm leading-relaxed text-warm-gray">
            By signing in, you agree to our{" "}
            <Link href="/terms" className="underline underline-offset-4 hover:text-burgundy">Terms</Link>
            {" "}and{" "}
            <Link href="/privacy" className="underline underline-offset-4 hover:text-burgundy">
              Privacy Policy
            </Link>.
          </p>
        </>
      )}

      <div className="mt-6 text-center">
        <Link href="/shop" className="studio-link underline underline-offset-4">Continue shopping</Link>
      </div>
    </section>
  );
}
