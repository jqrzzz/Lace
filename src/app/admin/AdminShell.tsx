"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  BookOpen, Boxes, Truck, ShoppingCart, Calculator, BookOpenCheck,
  Cable, ChartNoAxesCombined, ListChecks,
  ClipboardList,
  Compass,
  Heart,
  Inbox,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  ScrollText,
  Scissors,
  Spool,
  CalendarDays,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import CommandPalette from "@/components/ui/CommandPalette";
import { useAuth } from "@/lib/auth";
import { AdminProvider, useAdminActor, type AdminCounts } from "./AdminContext";
import type { AdminActor } from "@/lib/admin-auth";
import { clearDrafts } from "./sourcing/useDraft";
import styles from "./AdminShell.module.css";

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  ownerOnly?: boolean;
  badgeKey?: keyof AdminCounts;
};

const NAV: NavItem[][] = [
  [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/orders", label: "Orders", icon: ClipboardList },
    { href: "/admin/shipping", label: "Shipping", icon: Truck },
    { href: "/admin/inbox", label: "Inbox", icon: Inbox, badgeKey: "inbox_new" },
    { href: "/admin/follow-ups", label: "Follow-ups", icon: ListChecks, ownerOnly: true },
    { href: "/admin/approvals", label: "Approvals", icon: ShieldCheck, badgeKey: "approvals_pending" },
  ],
  [
    { href: "/admin/products", label: "Products", icon: ShoppingBag },
    { href: "/admin/inventory", label: "Inventory", icon: Boxes },
    { href: "/admin/replenishment", label: "Restock planner", icon: ChartNoAxesCombined },
    { href: "/admin/customers", label: "Customers", icon: Users },
    { href: "/admin/mission", label: "Mission", icon: Heart, badgeKey: "mission_pending" },
    { href: "/admin/inbox?filter=traveler", label: "Traveler review", icon: Compass },
  ],
  [
    { href: "/admin/sourcing", label: "Sourcing", icon: Scissors, ownerOnly: true },
    { href: "/admin/production", label: "Production", icon: Spool, ownerOnly: true },
    { href: "/admin/purchasing", label: "Purchasing", icon: ShoppingCart, ownerOnly: true },
    { href: "/admin/margins", label: "Margins", icon: Calculator, ownerOnly: true },
    { href: "/admin/books", label: "Books", icon: BookOpenCheck, ownerOnly: true },
  ],
  [
    { href: "/admin/chat", label: "Ask Vela", icon: Sparkles },
    { href: "/admin/marketing", label: "Marketing", icon: CalendarDays, ownerOnly: true },
    { href: "/admin/playbooks", label: "Playbooks", icon: BookOpen },
    { href: "/admin/connections", label: "AI & connections", icon: Cable, ownerOnly: true },
    { href: "/admin/audit", label: "Activity", icon: ScrollText },
    { href: "/admin/settings", label: "Settings", icon: Settings },
  ],
];

export default function AdminShell({
  initialActor,
  isPrelaunch,
  children,
}: {
  initialActor: AdminActor;
  isPrelaunch: boolean;
  children: React.ReactNode;
}) {
  return (
    <AdminProvider initialActor={initialActor}>
      <Chrome isPrelaunch={isPrelaunch}>{children}</Chrome>
    </AdminProvider>
  );
}

function Chrome({
  isPrelaunch,
  children,
}: {
  isPrelaunch: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const { actor, counts, countsUnavailable, refreshCounts } = useAdminActor();
  const { signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const palette = useRef<HTMLDialogElement>(null);
  const nav = NAV.map(section => section.filter(item => !item.ownerOnly || actor?.role === "owner"))
    .filter(section => section.length);
  const destinations = nav.flat();
  const active = pathname === "/admin/inbox" && params.get("filter") === "traveler"
    ? "/admin/inbox?filter=traveler"
    : destinations.find(({ href }) =>
        pathname === href || (href !== "/admin" && pathname.startsWith(href + "/")),
      )?.href;

  function openPalette() {
    drawer.current?.close();
    palette.current?.showModal();
  }

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 64rem)");
    const closeDrawer = () => drawer.current?.close();
    function onKeyDown(event: KeyboardEvent) {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      if (event.repeat) return;
      if (palette.current?.open) palette.current.close();
      else openPalette();
    }
    desktop.addEventListener("change", closeDrawer);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      desktop.removeEventListener("change", closeDrawer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    drawer.current?.close();
    palette.current?.close();
  }, [pathname, active]);

  async function handleSignOut() {
    setSigningOut(true);
    if (actor) clearDrafts(actor.id);
    try {
      await signOut();
    } finally {
      router.replace("/");
    }
  }

  if (!actor) return null;
  const name = actor.name || actor.email;
  const demo = actor.id === "demo";

  function rail(mobile: boolean) {
    const close = () => drawer.current?.close();
    return (
      <div className={styles.rail}>
        <div className="flex items-center justify-between px-6 py-5">
          <Link href="/admin" aria-label="Lace by La Luz overview" onClick={close}>
            <Image src="/brand/lace-by-la-luz-ivory.svg" width={153} height={48} alt="Lace by La Luz" />
          </Link>
          {mobile && (
            <button onClick={close} aria-label="Close menu" className="p-2 -mr-2">
              <X size={20} />
            </button>
          )}
        </div>

        <button
          onClick={openPalette}
          aria-haspopup="dialog"
          className="mx-4 px-3 py-2.5 flex items-center gap-3 rounded-lg bg-white/5 border border-white/20 hover:bg-white/10 text-[13px] text-white/90"
        >
          <Search size={16} />
          Quick switch
          {!mobile && <kbd aria-hidden className="ml-auto text-xs text-[#f1d4a6]">⌘ / Ctrl K</kbd>}
        </button>

        <nav aria-label="Administration" className="my-3 min-h-28 flex-1 overflow-y-auto overscroll-contain px-4">
          {nav.map((section) => (
            <div key={section[0].href} className="space-y-0.5 py-2 border-b border-white/15 last:border-none">
              {section.map(({ href, icon: Icon, label, badgeKey }) => {
                const badge = badgeKey ? counts[badgeKey] : 0;
                const current = active === href;
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={close}
                    aria-current={current ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 px-3 rounded-lg transition-colors text-sm",
                      mobile ? "min-h-11" : styles.navLink,
                      current ? "text-white font-medium bg-white/15" : "text-white/85 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <Icon size={17} strokeWidth={1.55} className="text-[#f1d4a6]" />
                    {label}
                    {badge > 0 && (
                      <span className="ml-auto bg-[#f6d8bf] text-[#45142a] text-xs font-medium rounded-full min-w-5 text-center px-1.5">
                        {badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
          {countsUnavailable && (
            <button className="text-xs text-[#f6d8bf] underline px-3 py-2" onClick={refreshCounts}>
              Retry loading counts
            </button>
          )}
        </nav>

        <Link
          href="/"
          onClick={close}
          className="mx-4 flex items-center gap-3 px-3 py-3 text-sm text-white/90 hover:bg-white/10 rounded-lg"
        >
          <Store size={17} strokeWidth={1.6} className="text-[#f1d4a6]" />
          View store
          <ArrowUpRight size={15} className="ml-auto" />
        </Link>
        <div className="border-t border-white/15 mt-2 px-6 py-4 flex gap-3 items-center">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm" title={name}>{name}</p>
            <p className="text-xs text-[#f1d4a6] mt-0.5">
              {demo ? "Demo · Sample data" : <span className="capitalize">{actor?.role}</span>}
              {!demo && isPrelaunch && " · Payments offline"}
            </p>
          </div>
          <button
            onClick={handleSignOut}
            disabled={signingOut}
            aria-label={demo ? "Leave demo" : "Sign out"}
            title={demo ? "Leave demo" : "Sign out"}
            className="p-2 -mr-2 rounded-lg hover:bg-white/10 disabled:opacity-60"
          >
            {signingOut ? <Loader2 size={17} className="animate-spin" /> : <LogOut size={17} />}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-cream flex">
      <aside className="hidden lg:block sticky top-0 w-64 h-dvh shrink-0">
        {rail(false)}
      </aside>
      <dialog
        ref={drawer}
        aria-label="Admin menu"
        className={cn(styles.modal, "fixed m-0 h-dvh max-h-dvh w-72 max-w-[90vw] bg-transparent")}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        {rail(true)}
      </dialog>

      <div className="min-w-0 flex-1 flex flex-col">
        <header className="lg:hidden flex items-center gap-2 sticky top-0 z-30 px-2 py-1.5 bg-[#491c2c] text-white">
          <button
            onClick={() => drawer.current?.showModal()}
            aria-label="Open menu"
            aria-haspopup="dialog"
            className="p-3"
          >
            <Menu size={20} />
          </button>
          <div className="flex-1 min-w-0">
            <p className="truncate font-heading text-xl font-semibold leading-tight">
              {destinations.find(({ href }) => href === active)?.label ?? "Admin"}
            </p>
            {isPrelaunch && (
              <p className="text-[11px] text-[#f6d8bf]">
                {demo ? "Demo · Sample data" : "Payments offline"}
              </p>
            )}
          </div>
          <button
            onClick={openPalette}
            aria-label="Quick switch"
            aria-haspopup="dialog"
            className="p-3"
          >
            <Search size={19} />
          </button>
          <Link href="/" aria-label="View store" className="p-3">
            <Store size={19} />
          </Link>
        </header>
        <main id="main" className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      <CommandPalette dialogRef={palette} destinations={destinations} demo={demo} className={styles.modal} />
    </div>
  );
}
