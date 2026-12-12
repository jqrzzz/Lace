"use client";

import Link from "next/link";
import { Brand } from "./Brand";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { usePassport } from "@/components/traveler/Passport";
import CartDrawer from "./CartDrawer";

const links = [
  ["/shop", "Shop Veils"], ["/traveler", "Traveler Collection"],
  ["/story", "Our Story"], ["/mission", "Our Mission"], ["/journal", "Journal"],
];
const more = [
  ["/traveler/contribute", "Suggest a church"], ["/journey", "Giving journey"],
  ["/centennial", "Centennial"], ["/faq", "Questions & care"], ["/contact", "Contact"],
];

export default function Header() {
  const pathname = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const cart = useCart();
  const { user } = useAuth();
  const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const saved = usePassport();
  const account = user ? ["/account", "Account"] : ["/login", "Sign in"];
  const passport = "Passport" + (saved.length ? " (" + saved.length + ")" : "");
  const active = (path: string) => pathname === path ? "page"
    : pathname.startsWith(path + "/") || (path === "/shop" && pathname.startsWith("/product/")) ? "location" : undefined;

  return (
    <>
      <div className="announcement">
        <Link href="/mission">Buy one, give one</Link>
        <span aria-hidden />
        <Link href="/faq#shipping">Free US shipping on $75+</Link>
      </div>
      <header className="studio-header">
        <div className="header-inner">
          <button className="menu-trigger" aria-label="Open menu" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>Menu</button>
          <Link href="/" className="studio-logo"><Brand /></Link>
          <nav aria-label="Main">
            {links.map(([href, label]) => (
              <Link key={href} href={href} aria-current={active(href)}>{label}</Link>
            ))}
          </nav>
          <div className="header-actions">
            <Link href={account[0]}>{account[1]}</Link>
            <Link href="/traveler/passport" aria-label={`My passport, ${saved.length} saved`}>{passport}</Link>
            <button onClick={cart.toggleCart} aria-haspopup="dialog" aria-label={`Open cart, ${itemCount} items`}>Cart ({itemCount})</button>
          </div>
        </div>
        <dialog className="studio-menu" aria-label="Menu" ref={menu} onClick={e => {
          if (e.target === e.currentTarget) menu.current?.close();
        }}>
          <div>
            <div className="mb-6 flex items-center justify-between">
              <span className="studio-logo"><Brand /></span>
              <button className="py-3 text-sm" aria-label="Close menu" onClick={() => menu.current?.close()}>Close</button>
            </div>
            {[...links, ["/traveler/passport", "My " + passport], ...more, account].map(([href, label]) => (
              <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} onClick={() => menu.current?.close()}>{label}</Link>
            ))}
          </div>
        </dialog>
      </header>
      <CartDrawer />
    </>
  );
}
