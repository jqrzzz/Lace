import { resolveStudy } from "@/lib/atlas";
import { getLocale, type LocaleParams } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import DesignStudio from "./DesignStudio";

type Props = { params: LocaleParams; searchParams?: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return pageMetadata("/design", es ? "Diseña una chalina" : "Design a lace chalina",
    es ? "Elige entre cuatro bordados, prueba tonos de hilo y combina el encaje con un dije de 19 mm. Imprime una tarjeta con tu diseño de la Colección Viajera."
      : "Choose an embroidered motif, try four thread colors and pair the lace with a 19 mm rosette pendant. Print a keepsake card of your Traveler chalina.",
    "/design/opengraph-image", lang);
}

export default async function DesignPage({ params, searchParams }: Props) {
  const lang = await getLocale(params);
  const query = await searchParams;
  const { place, motif } = resolveStudy(query);
  // Only pin the keepsake to a place when it came from a valid atlas link.
  const cardCity = query?.church === place.id ? place.city : undefined;
  return <DesignStudio key={place.id + motif.slug} lang={lang} cardCity={cardCity} initial={motif.slug} />;
}
