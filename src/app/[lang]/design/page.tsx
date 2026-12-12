import { resolveStudy } from "@/lib/atlas";
import { getLocale, type LocaleParams } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import DesignStudio from "./DesignStudio";

type Props = { params: LocaleParams; searchParams?: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return pageMetadata("/design", es ? "Diseña una chalina" : "Design a lace chalina",
    es ? "Prueba el dije de 19 mm sobre cuatro chalinas cortas de encaje, borda un nombre y una fecha, y guarda tu propuesta para la Colección Viajera."
      : "Pair a 19 mm rosette pendant with four short lace chalinas, add a name and date in metallic thread and print a card of your Traveler design.",
    "/design/opengraph-image", lang);
}

export default async function DesignPage({ params, searchParams }: Props) {
  const lang = await getLocale(params);
  const { place, motif } = resolveStudy(await searchParams);
  return <DesignStudio key={place.id + motif.slug} lang={lang} city={place.city} initial={motif.slug} />;
}
