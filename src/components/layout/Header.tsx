"use client";

import Link from "next/link";
import { Brand } from "./Brand";
import { usePathname } from "next/navigation";
import { Heart, Menu, ShoppingBag, User, X } from "lucide-react";
import { useRef } from "react";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";
import { usePassport } from "@/components/traveler/Passport";
import CartDrawer from "./CartDrawer";
import ConciergeWidget from "@/components/concierge/ConciergeWidget";

const links = [
  ["/shop", "Shop Veils"], ["/traveler", "Traveler Collection"],
  ["/story", "Our Story"], ["/mission", "Our Mission"], ["/journal", "Journal"],
];
const mobileLinks = [
  ...links, ["/traveler/passport", "My Passport"], ["/traveler/contribute", "Become a Contributor"],
  ["/journey", "Journey"], ["/centennial", "100 Years"], ["/faq", "FAQ"], ["/contact", "Contact"],
];

export default function Header({ showConcierge }: { showConcierge: boolean }) {
  const pathname = usePathname();
  const menu = useRef<HTMLDialogElement>(null);
  const cart = useCart();
  const { user } = useAuth();
  const itemCount = cart.items.reduce((sum, item) => sum + item.quantity, 0);
  const saved = usePassport();

  return (
    <>
      <div className="announcement">
        <Link href="/mission">Buy one, give one</Link>
        <span aria-hidden>✦</span>
        <Link href="/faq">Free US shipping on $75+</Link>
      </div>
      <header className="studio-header">
        <div className="header-inner">
          <button className="menu-trigger" aria-label="Open menu" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
            <Menu />
          </button>
          <Link href="/" className="studio-logo">
            <Brand />
          </Link>
          <nav aria-label="Main">
            {links.map(([href, label]) => (
              <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>
                {label}
              </Link>
            ))}
          </nav>
          <div className="header-actions">
            {showConcierge && <ConciergeWidget />}
            <Link className="account-link" href={user ? "/account" : "/login"} aria-label={user ? "My account" : "Sign in"}>
              <User />
            </Link>
            <Link href="/traveler/passport" aria-label={`My passport, ${saved.length} saved`} title="My passport">
              <Heart fill={saved.length ? "currentColor" : "none"} />
            </Link>
            <button onClick={cart.toggleCart} aria-label={`Open cart, ${itemCount} items`}>
              <ShoppingBag />
              {itemCount > 0 && <span className="bag-count">{itemCount}</span>}
            </button>
          </div>
        </div>
        <dialog className="studio-menu" aria-label="Menu" ref={menu} onClick={e => {
          if (e.target === e.currentTarget) menu.current?.close();
        }}>
          <div>
            <div className="mb-4 flex items-center justify-between">
              <span className="studio-logo"><Brand /></span>
              <button className="p-2" aria-label="Close menu" onClick={() => menu.current?.close()}><X /></button>
            </div>
            {[...mobileLinks, user ? ["/account", "My account"] : ["/login", "Sign in"]].map(([href, label]) => (
              <Link key={href} href={href} onClick={() => menu.current?.close()}>{label}</Link>
            ))}
          </div>
        </dialog>
      </header>
      <CartDrawer />
    </>
  );
}
