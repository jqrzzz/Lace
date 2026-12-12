import { getLocale } from "@/lib/i18n";
import { privateMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const lang = await getLocale(params);
  return privateMetadata(lang === "es" ? "Iniciar sesión" : "Sign in");
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
