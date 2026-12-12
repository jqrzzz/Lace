import { resolveStudy } from "@/lib/atlas";
import { getLocale, type LocaleParams } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import DesignStudio from "./DesignStudio";

type Props = { params: LocaleParams; searchParams?: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return pageMetadata("/design", es ? "Diseña una chalina" : "Design a lace chalina",
    es ? "Prueba cuatro diseños de encaje, personaliza el bordado con un nombre y una fecha y guarda una tarjeta con tu propuesta para la Colección Viajera."
      : "Explore four lace veils, try metallic threads and embroider a name and date in a virtual preview. Keep a printable card of your Traveler design.",
    "/design/opengraph-image", lang);
}

export default async function DesignPage({ params, searchParams }: Props) {
  const lang = await getLocale(params);
  const { place, motif } = resolveStudy(await searchParams);
  return <DesignStudio key={place.id + motif.slug} lang={lang} city={place.city} initial={motif.slug} />;
}
