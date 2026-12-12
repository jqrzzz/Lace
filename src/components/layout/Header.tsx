"use client";

import Link from "@/components/StoreLink";
import { Brand } from "./Brand";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { unprefix } from "@/lib/i18n";
import { useLocale } from "@/components/LocaleProvider";
import { usePassport } from "@/components/traveler/Passport";
import LanguageLink from "./LanguageLink";
import CartDrawer from "./CartDrawer";

const links = [
  ["/shop", "Shop Veils", "Velos"], ["/traveler", "Traveler Collection", "Colección Viajera"],
  ["/story", "Our Story", "Nuestra historia"], ["/mission", "Our Mission", "Nuestra misión"],
  ["/lookbook", "Lookbook", "Catálogo"],
];
const discover = [
  ["/craft", "Our craft", "Nuestro oficio"], ["/design", "Design studio", "Diseña tu velo"],
  ["/gift", "Gift dedications", "Dedicatorias"], ["/impact", "Giving report", "Informe de entregas"],
  ["/journal", "Journal", "Diario"],
];
const more = [
  ["/#collections", "Collections", "Colecciones"], ["/traveler#stitch", "Design a chalina", "Diseña una chalina"],
  ["/traveler/contribute", "Suggest a church", "Sugiere una iglesia"], ["/journey", "Giving journey", "El viaje de un velo"],
  ["/centennial", "Centennial", "Centenario"], ["/faq", "Questions & care", "Preguntas y cuidados"],
  ["/contact", "Contact", "Contacto"],
];

export default function Header() {
  const es = useLocale() === "es";
  const pathname = unprefix(usePathname());
  const menu = useRef<HTMLDialogElement>(null);
  const cart = useCart();
  const { user } = useAuth();
  const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const saved = usePassport();
  const account = user ? ["/account", "Account", "Mi cuenta"] : ["/login", "Sign in", "Iniciar sesión"];
  const count = saved.length ? " (" + saved.length + ")" : "";
  const active = (path: string) => pathname === path ? "page"
    : pathname.startsWith(path + "/") || (path === "/shop" && pathname.startsWith("/product/")) ? "location" : undefined;

  return (
    <>
      <div className="announcement">
        <Link href="/mission">{es ? "Compra uno, regala otro" : "Buy one, give one"}</Link>
        <span aria-hidden />
        <Link href="/faq#shipping">{es ? "Envío gratis en EE. UU. desde $75" : "Free US shipping on $75+"}</Link>
        <LanguageLink />
      </div>
      <header className="studio-header">
        <div className="header-inner">
          <button className="menu-trigger" aria-label={es ? "Abrir menú" : "Open menu"} aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>{es ? "Menú" : "Menu"}</button>
          <Link href="/" className="studio-logo"><Brand /></Link>
          <nav aria-label={es ? "Principal" : "Main"}>
            {links.map(([href, label, spanish]) => (
              <Link key={href} href={href} aria-current={active(href)}>{es ? spanish : label}</Link>
            ))}
            <button className="discover-menu" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
              {es ? "Explorar" : "Explore"}
            </button>
          </nav>
          <div className="header-actions">
            <Link href={account[0]}>{account[es ? 2 : 1]}</Link>
            <Link href="/traveler/passport" aria-label={es ? `Mi pasaporte, ${saved.length} guardados` : `My passport, ${saved.length} saved`}>
              {es ? "Pasaporte" : "Passport"}{count}
            </Link>
            <button onClick={cart.toggleCart} aria-haspopup="dialog"
              aria-label={es ? `Abrir carrito, ${itemCount} artículos` : `Open cart, ${itemCount} items`}>
              {es ? "Carrito" : "Cart"} ({itemCount})
            </button>
          </div>
        </div>
        <dialog className="studio-menu" aria-label={es ? "Menú" : "Menu"} ref={menu} onClick={e => {
          if (e.target === e.currentTarget) menu.current?.close();
        }}>
          <div>
            <div className="mb-6 flex items-center justify-between">
              <span className="studio-logo"><Brand /></span>
              <button className="py-3 text-sm" aria-label={es ? "Cerrar menú" : "Close menu"} onClick={() => menu.current?.close()}>{es ? "Cerrar" : "Close"}</button>
            </div>
            {[...discover, ...links, ["/traveler/passport", "My Passport" + count, "Mi pasaporte" + count], ...more, account].map(([href, label, spanish]) => (
              <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} onClick={() => menu.current?.close()}>{es ? spanish : label}</Link>
            ))}
            <LanguageLink />
          </div>
        </dialog>
      </header>
      <CartDrawer />
    </>
  );
}
