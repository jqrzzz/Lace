"use client";

import { usePathname } from "next/navigation";
import { useLocale } from "@/components/LocaleProvider";
import { localize, unprefix } from "@/lib/i18n";

export default function LanguageLink() {
  const target = useLocale() === "es" ? "en" : "es";
  const destination = localize(unprefix(usePathname()), target);
  const href = destination.startsWith("//") ? localize("/", target) : destination;
  return (
    <a href={href} lang={target} hrefLang={target} className="language-link"
      onClick={event => {
        // Read the current filters and fragment at navigation time so the
        // server-rendered language link stays cacheable and works without JS.
        const url = new URL(window.location.href);
        url.pathname = href;
        event.currentTarget.href = url.href;
      }}>
      {target === "es" ? "Español" : "English"}
    </a>
  );
}
