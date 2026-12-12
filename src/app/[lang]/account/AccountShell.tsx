"use client";

import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { localize } from "@/lib/i18n";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const lang = useLocale();
  const es = lang === "es";
  const pathname = usePathname();
  const { user, loading, signOut } = useAuth();

  if (loading) {
    return (
      <p role="status" className="py-32 text-center text-warm-gray">
        {es ? "Cargando tu cuenta…" : "Loading your account…"}
      </p>
    );
  }

  if (!user) {
    return (
      <section className="mx-auto max-w-lg px-6 py-24 text-center sm:py-32">
        <p className="studio-kicker justify-center">{es ? "Mi cuenta" : "My Account"}</p>
        <h1 className="mt-4 font-heading text-4xl text-ink sm:text-5xl">
          {es ? "Inicia sesión para continuar" : "Sign In to Continue"}
        </h1>
        <p className="mt-4 mb-8 text-warm-gray">
          {es
            ? "Consulta tus pedidos y los velos que apartamos para donar con cada compra."
            : "See your orders and the veils set aside with each purchase."}
        </p>
        <Link
          href={pathname === localize("/account/orders", lang) ? "/login?next=/account/orders" : "/login"}
          className="studio-button"
        >
          {es ? "Iniciar sesión" : "Sign In"}
        </Link>
      </section>
    );
  }

  const nav = [
    { href: "/account", label: es ? "Cuenta" : "Account" },
    { href: "/account/orders", label: es ? "Historial de pedidos" : "Order History" },
  ];
  return (
    <div className="mx-auto max-w-5xl px-5 pt-12 pb-24 text-ink sm:px-8 sm:pt-20">
      <p className="studio-kicker">{es ? "Mi cuenta" : "My Account"}</p>
      <h1 className="mt-3 font-heading text-5xl sm:text-6xl">{es ? "Bienvenida" : "Welcome back"}</h1>
      <div className="mt-2 flex flex-wrap items-center gap-x-5 text-sm">
        <p className="wrap-anywhere text-warm-gray">{user.email}</p>
        <button onClick={signOut} className="py-3 text-burgundy underline underline-offset-4">
          {es ? "Cerrar sesión" : "Sign Out"}
        </button>
      </div>
      <nav aria-label={es ? "Cuenta" : "Account"} className="mt-6 mb-10 flex gap-7 border-b border-border">
        {nav.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === localize(href, lang) ? "page" : undefined}
            className="border-b-2 border-transparent py-3 text-sm text-warm-gray hover:text-burgundy aria-[current=page]:border-burgundy aria-[current=page]:text-burgundy"
          >
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
