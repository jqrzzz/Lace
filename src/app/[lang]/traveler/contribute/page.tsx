import { proposal } from "@/lib/atlas";
import Image from "next/image";
import Link from "@/components/StoreLink";
import { isLaceDbConfigured } from "@/lib/db";
import { isEmailConfigured } from "@/lib/email";
import { getLocale } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import ContributionForm from "./ContributionForm";

type Props = { params: Promise<{ lang: string }>; searchParams?: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return pageMetadata(
    "/traveler/contribute",
    es ? "Sugiere una iglesia para la Colección Viajera" : "Suggest a church for the Traveler Collection",
    es
      ? "Comparte un recuerdo de viaje o sugiere un detalle para un velo de encaje. Conoce cómo revisamos tu propuesta en privado."
      : "Share a travel memory or suggest a detail for a lace veil design. Learn how the studio reviews submissions privately.",
    "/traveler/opengraph-image",
    lang,
  );
}

// Check the studio's delivery options at request time, including in builds
// promoted between preview and production without a rebuild.
export const dynamic = "force-dynamic";

export default async function ContributePage({ params, searchParams }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  const initial = proposal(await searchParams, lang);
  return (
    <section className="mx-auto max-w-6xl px-5 pt-7 pb-20 sm:px-10 sm:pt-10 lg:pb-28">
      <Link href="/traveler" className="inline-flex items-center gap-2 text-xs text-warm-gray hover:text-burgundy">
        {es ? "Colección Viajera" : "Traveler Collection"}
      </Link>
      <div className="mt-8 grid gap-10 lg:mt-14 lg:grid-cols-[5fr_7fr] lg:gap-20">
        <div>
          <p className="mb-4 text-[11px] font-medium uppercase tracking-[0.24em] text-burgundy">
            {es ? "Tu viaje, tu historia" : "Traveling contributors"}
          </p>
          <h1 className="text-balance text-4xl text-ink sm:text-5xl lg:text-[3.55rem]">
            {es ? "Un recuerdo de " : "A note from "}
            <em className="whitespace-nowrap text-burgundy">{es ? "tu viaje" : "your journey"}</em>
          </h1>
          <p className="mt-5 max-w-xl leading-7 text-warm-gray">
            {es
              ? "¿Qué recuerdas de una iglesia que visitaste? Una flor junto a la puerta o la curva de una ventana podría inspirar nuestro próximo velo."
              : "What do you remember about a church you visited? A flower by the door or the curve of a window might inspire the next veil."}
          </p>
          <figure className="mt-9 hidden lg:block">
            <Image
              src="/images/traveler/guadalajara.webp"
              alt={es ? "Un sol bordado y un dije de roseta sobre encaje marfil" : "An embroidered sun and rosette pendant on ivory lace"}
              width={1536}
              height={1024}
              loading="eager"
              sizes="(min-width: 1024px) 412px, 1px"
              className="w-full object-cover"
            />
            <figcaption className="mt-3 text-xs italic text-warm-gray">
              {es ? "Propuesta de bordado del sol · Guadalajara, México" : "Sun motif study · Guadalajara, México"}
            </figcaption>
          </figure>
        </div>
        <ContributionForm initial={initial} canSend={isLaceDbConfigured() || isEmailConfigured()} />
      </div>
    </section>
  );
}
