import { getLocale } from "@/lib/i18n";
import { privateMetadata } from "@/lib/seo";
import AccountShell from "./AccountShell";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const lang = await getLocale(params);
  return privateMetadata(lang === "es" ? "Mi cuenta" : "Your account");
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AccountShell>{children}</AccountShell>;
}
