"use client";

import { useRef, useState } from "react";
import Link from "@/components/StoreLink";
import { useLocale } from "@/components/LocaleProvider";
import { colorName, displayPrice, productName, styleName } from "@/lib/catalog-i18n";
import { track } from "@/lib/analytics";
import type { Product } from "@/lib/products";
import ProductPortrait from "./ProductPortrait";
import { questions, suggestVeil, type GuideOption } from "./veil-guide";

const link = "min-h-11 text-[13px] text-burgundy underline underline-offset-4 hover:decoration-burgundy/40";

export default function VeilGuide({ products }: { products: Product[] }) {
  const lang = useLocale();
  const es = lang === "es";
  const title = es ? "Guía de velos" : "Veil guide";
  const [answers, setAnswers] = useState<GuideOption[]>([]);
  const [open, setOpen] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const step = answers.length;
  const question = questions[step];
  const pick = !question ? suggestVeil(products, answers) : null;

  function update(next: GuideOption[], active = true) {
    setAnswers(next);
    setOpen(active);
    requestAnimationFrame(() => heading.current?.focus());
    if (next.length === questions.length) {
      track("veil_picker_completed", {
        item_id: suggestVeil(products, next)?.product.slug,
        tags: next.flatMap(answer => answer.tags).join(","),
      });
    }
  }

  return (
    <section aria-label={title} id="veil-guide" className="mt-14 border-y border-border py-8 sm:py-12 scroll-mt-28">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="studio-kicker mb-2">
            {title} {open && question && ` · ${step + 1} ${es ? "de" : "of"} ${questions.length}`}
          </p>
          <h2 tabIndex={-1} ref={heading} className="text-[clamp(2rem,3vw,3.4rem)] leading-tight tracking-tight focus:outline-none">
            {!open ? <>{es ? "Encuentra tu" : "Find your"} <em className="text-burgundy">{es ? "velo" : "veil"}</em></>
              : question?.prompt[lang] ?? (es ? "Un estilo para ti" : "A style to try")}
          </h2>
          {!open && <p className="mt-3 text-sm text-warm-gray leading-relaxed">
            {es ? "Responde tres preguntas sobre la ocasión, el encaje y el color para descubrir un velo de la colección."
              : "Answer three questions about the occasion, lace and color for a suggestion from the collection."}
          </p>}
        </div>
        {open ? (
          <button className={link} onClick={() => update([], false)}>{es ? "Cerrar guía" : "Close guide"}</button>
        ) : (
          <button className="studio-button" onClick={() => update([])}>{es ? "Empezar la guía" : "Start the guide"}</button>
        )}
      </div>
      {open && question && (
        <div className="mt-6">
          <div className="flex flex-wrap gap-2 sm:gap-3" role="group" aria-label={question.prompt[lang]}>
            {question.options.map(option => (
              <button key={option.label.en} onClick={() => update([...answers, option])}
                className="inline-flex items-center min-h-12 px-4 gap-2 border border-border text-sm hover:border-burgundy hover:text-burgundy transition-colors">
                {option.swatch && <span className="size-5 border border-black/20" aria-hidden style={{ backgroundColor: option.swatch }}/>}
                {option.label[lang]}
              </button>
            ))}
          </div>
          {step > 0 && <button className={link + " mt-4"} onClick={() => update(answers.slice(0, -1))}>{es ? "Pregunta anterior" : "Previous question"}</button>}
        </div>
      )}
      {open && pick && (
        <div className="mt-6 grid sm:grid-cols-[180px_1fr] items-center gap-6">
          <ProductPortrait slug={pick.product.slug} color={pick.color} gradient={pick.product.placeholder.gradient} className="aspect-[3/4] w-36 sm:w-full" />
          <div>
            <p className="text-xs text-warm-gray">{answers.map(answer => answer.label[lang]).join(" · ")}</p>
            <h3 className="mt-2 text-3xl">{productName(pick.product.name, lang)} {es ? "en" : "in"} {colorName(pick.color, lang)}</h3>
            {!pick.matchesPalette && <p className="mt-2 text-sm text-warm-gray">{es ? "El tono que elegiste no está disponible. Te sugerimos esta alternativa." : "Your preferred shade is unavailable. Here’s an alternative."}</p>}
            <p className="my-4 text-sm text-warm-gray">{pick.product.style && styleName(pick.product.style, lang) + " · "}{displayPrice(pick.product.price, lang)}{pick.product.preOrder && (es ? " · Preventa" : " · Pre-order")}</p>
            <div className="flex items-center flex-wrap gap-x-6 gap-y-2">
              <Link className="studio-button" href={{ pathname: "/product/" + pick.product.slug, query: { color: pick.color } }}>
                {es ? "Ver" : "View"} {productName(pick.product.name, lang)}
              </Link>
              <button className={link} onClick={() => update(answers.slice(0, -1))}>{es ? "Cambiar tono" : "Change shade"}</button>
              <button className={link} onClick={() => update([])}>{es ? "Volver a empezar" : "Start over"}</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
