import { getLocale } from "@/lib/i18n";
import { privateMetadata } from "@/lib/seo";
import { ContributeBand } from "@/components/traveler/Collection";
import SavedDesigns from "./SavedDesigns";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  return privateMetadata(lang === "es" ? "Mi pasaporte · Colección Viajera" : "My Traveler Passport");
}

export default async function PassportPage({ params }: Props) {
  const lang = await getLocale(params);
  return (
    <>
      <SavedDesigns />
      <ContributeBand lang={lang} />
    </>
  );
}
