import { getLocale, type LocaleParams } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";
import Dedication from "./Dedication";

type Props = { params: LocaleParams };

export async function generateMetadata({ params }: Props) {
  const lang = await getLocale(params);
  const es = lang === "es";
  return pageMetadata(
    "/gift",
    es ? "Dedica una tarjeta con tu velo" : "Make a keepsake card for a veil",
    es ? "Elige el papel, escribe una dedicatoria e imprime una tarjeta para acompañar tu velo. También puedes usar el texto como mensaje de regalo en tu pedido."
      : "Choose a paper, write a dedication and print a keepsake card to give with a veil. Use the message as the gift note for your order if you wish.",
    "/gift/opengraph-image", lang,
  );
}

export default async function GiftPage({ params }: Props) {
  return <Dedication lang={await getLocale(params)} />;
}
