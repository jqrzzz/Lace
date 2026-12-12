"use client";

import { usePathname } from "next/navigation";
import Header from "./Header";
import { BrandIntro } from "./Brand";
import { useEffect } from "react";
import Footer from "./Footer";

export default function ShellWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");
  const hideConcierge =
    isAdmin ||
    pathname === "/cart" ||
    pathname === "/traveler/contribute" ||
    pathname.startsWith("/order/") ||
    pathname === "/login";

  useEffect(() => {
    if (isAdmin) return;
    const root = document.documentElement;
    function dismiss() {
      delete root.dataset.intro;
    }
    function finish(event: AnimationEvent) {
      if (event.animationName === "intro-lift") dismiss();
    }
    const events = ["keydown", "pointerdown", "wheel", "touchstart"] as const;
    for (const type of events) window.addEventListener(type, dismiss, { passive: true });
    document.addEventListener("animationend", finish);
    return () => {
      for (const type of events) window.removeEventListener(type, dismiss);
      document.removeEventListener("animationend", finish);
    };
  }, [isAdmin]);

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      <BrandIntro />
      <Header showConcierge={!hideConcierge} />
      <main id="main" className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
