export const locales = ["en", "es"] as const;
export type Locale = (typeof locales)[number];
export type LocaleParams = Promise<{ lang: string }>;

// The storefront layout rejects unknown locale segments. English uses
// its original unprefixed URLs, including on static exports of metadata.
export async function getLocale(params: Promise<{ lang?: string }>): Promise<Locale> {
  return (await params).lang === "es" ? "es" : "en";
}

export function unprefix(path: string): string {
  return path.replace(/^\/(?:es|en)(?=\/|[?#]|$)\/?/, "/");
}

export function localize(path: string, lang: Locale): string {
  if (lang !== "es" || !/^\/(?!\/)/.test(path) ||
      /^\/(?:es|admin|api|auth|_next|images|brand|fonts)(?:\/|[?#]|$)/.test(path) ||
      /\.\w+(?:[?#]|$)/.test(path)) return path;
  const target = unprefix(path);
  return "/es" + target.replace(/^\/(?=[?#]|$)/, "");
}
