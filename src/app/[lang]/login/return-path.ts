import { localize, type Locale } from "@/lib/i18n";

// The same internal destination is used for a current session and the email link.
export function returnPath(next: string | null, lang: Locale) {
  const fallback = localize("/account", lang);
  if (!next?.startsWith("/") || next.startsWith("//") || /[\\\r\n\t]/.test(next)) return fallback;
  const url = new URL(next, "https://store.invalid");
  const path = localize(url.pathname, lang) + url.search + url.hash;
  return path.startsWith("/") && !path.startsWith("//") ? path : fallback;
}
