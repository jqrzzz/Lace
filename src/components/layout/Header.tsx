"use client";

import Image from "next/image";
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

const shopping = [
  ["/shop", "Shop chalinas", "Chalinas"], ["/lookbook", "Lookbook", "Catálogo"],
  ["/traveler", "Traveler Collection", "Colección Viajera"], ["/#collections", "Collections", "Colecciones"],
  ["/design", "Design a chalina", "Diseña una chalina"], ["/gift", "Gift dedications", "Dedicatorias"],
];
const house = [
  ["/#signature", "The pendant", "El dije"], ["/craft", "Our craft", "Nuestro oficio"],
  ["/story", "Our story", "Nuestra historia"], ["/mission", "Our mission", "Nuestra misión"],
  ["/impact", "Giving report", "Informe de entregas"], ["/journal", "Journal", "Diario"],
];
const more = [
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
  function links(items: string[][]) {
    return items.map(([href, label, spanish]) => (
      <Link key={href} href={href} aria-current={active(href)} onClick={() => menu.current?.close()}>{es ? spanish : label}</Link>
    ));
  }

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
          <nav aria-label={es ? "Principal" : "Main"}>
            <button className="menu-trigger" aria-label={es ? "Abrir menú" : "Open menu"} aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
              <i aria-hidden="true" />{es ? "Menú" : "Menu"}
            </button>
            {links([shopping[0], ["/traveler", "Traveler", "Viajera"], shopping[1]])}
          </nav>
          <Link href="/" className="studio-logo"><Brand /></Link>
          <div className="header-actions">
            {links([house[2], ["/traveler/passport", "Passport" + count, "Pasaporte" + count], account])}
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
            <div className="menu-bar">
              <span className="studio-logo"><Brand /></span>
              <button onClick={() => menu.current?.close()}>{es ? "Cerrar menú" : "Close menu"}</button>
            </div>
            <Link href="/#signature" className="menu-art" onClick={() => menu.current?.close()}>
              <Image unoptimized width={621} height={621} src="/images/pendant/rose.webp" alt="" />
              <span>{es ? "El dije de La Luz" : "The La Luz pendant"}</span>
            </Link>
            <nav aria-label={es ? "Tienda" : "Shop"}>{links(shopping)}</nav>
            <nav aria-label={es ? "La casa" : "The house"}>{links(house)}</nav>
            <nav aria-label={es ? "Más" : "More"}>{links([
              ["/traveler/passport", "My passport" + count, "Mi pasaporte" + count], account, ...more,
            ])}<LanguageLink /></nav>
          </div>
        </dialog>
      </header>
      <CartDrawer />
    </>
  );
}
