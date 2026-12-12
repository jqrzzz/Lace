import { notFound } from "next/navigation";
import { locales, type LocaleParams } from "@/lib/i18n";
import SiteDocument from "../SiteDocument";

export { metadata } from "../SiteDocument";

export function generateStaticParams() {
  return locales.map(lang => ({ lang }));
}

export default async function StoreLayout({ children, params }: {
  children: React.ReactNode;
  params: LocaleParams;
}) {
  const { lang } = await params;
  if (lang !== "en" && lang !== "es") notFound();
  return <SiteDocument lang={lang}>{children}</SiteDocument>;
}
