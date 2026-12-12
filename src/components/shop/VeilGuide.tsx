"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "@/components/StoreLink";
import s from "./VeilGuide.module.css";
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
  const guide = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const step = answers.length;
  const question = questions[step];
  const pick = !question ? suggestVeil(products, answers) : null;
  const [hint, setHint] = useState<GuideOption>();
  const preview = open && hint ? suggestVeil(products, [...answers, hint]) : pick;
  const cover = ["/images/craft/arch.webp", "/images/shop/grace-detail.webp", "/images/craft/thread.webp"][step];

  function update(next: GuideOption[], active = true) {
    setHint(undefined);
    setAnswers(next);
    setOpen(active);
    requestAnimationFrame(() => {
      const section = guide.current;
      if (!section) return;
      heading.current?.focus({ preventScroll: true });
      const rect = section.getBoundingClientRect();
      if (active && (!open || rect.top < 92 || rect.bottom > window.innerHeight)) {
        const target = rect.height < window.innerHeight - 110 ? section : heading.current;
        target?.scrollIntoView({ block: "start" });
      }
    });
    if (next.length === questions.length) {
      track("veil_picker_completed", {
        item_id: suggestVeil(products, next)?.product.slug,
        tags: next.flatMap(answer => answer.tags).join(","),
      });
    }
  }

  return (
    <section ref={guide} aria-label={title} id="veil-guide" className={s.guide}>
      <div className={s.visual} aria-hidden="true">
        {preview ? (
          <ProductPortrait key={preview.product.slug + preview.color} slug={preview.product.slug}
            color={preview.color} gradient={preview.product.placeholder.gradient} className={s.portrait} />
        ) : (
          <Image key={cover} src={cover ?? "/images/craft/thread.webp"} fill alt="" className="object-cover" unoptimized />
        )}
      </div>
      <div className={s.copy}>
        <div className={s.header}>
          <div className="min-w-0">
            <p className="studio-kicker mb-2">
              {title} {open && question && ` · ${step + 1} ${es ? "de" : "of"} ${questions.length}`}
            </p>
            <h2 tabIndex={-1} ref={heading} className={s.heading}>
              {!open ? <>{es ? "Encuentra tu" : "Find your"} <em className="text-burgundy">{es ? "velo" : "veil"}</em></>
                : question?.prompt[lang] ?? (es ? "Un estilo para ti" : "A style to try")}
            </h2>
            {!open && <p className="mt-5 text-[15px] text-warm-gray leading-relaxed max-w-md">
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
            <div className={s.choices} role="group" aria-label={question.prompt[lang]}
              onMouseLeave={() => setHint(undefined)} onBlur={() => setHint(undefined)}>
              {question.options.map(option => (
                <button key={option.label.en} onClick={() => update([...answers, option])}
                  onMouseEnter={() => setHint(option)} onFocus={() => setHint(option)}>
                  {option.swatch && <span className="size-5 border border-black/20" aria-hidden style={{ backgroundColor: option.swatch }}/>}
                  {option.label[lang]}
                </button>
              ))}
            </div>
            {step > 0 && <button className={link + " mt-4"} onClick={() => update(answers.slice(0, -1))}>{es ? "Pregunta anterior" : "Previous question"}</button>}
          </div>
        )}
        {open && pick && (
          <div className="mt-6">
            <div>
              <p className="text-xs text-warm-gray">{answers.map(answer => answer.label[lang]).join(" · ")}</p>
              <h3 className="mt-2 text-3xl">{productName(pick.product.name, lang)} {es ? "en" : "in"} {colorName(pick.color, lang)}</h3>
              {!pick.matchesPalette && <p className="mt-2 text-sm text-warm-gray">{es ? "El tono que elegiste no está disponible. Te sugerimos esta alternativa." : "Your preferred shade is unavailable. Here’s an alternative."}</p>}
              <p className="my-4 text-sm text-warm-gray">{pick.product.style && styleName(pick.product.style, lang) + " · "}{displayPrice(pick.product.price, lang)}{pick.product.preOrder && (es ? " · Preventa" : " · Pre-order")}</p>
              <p className="mb-5 text-xs text-warm-gray">{es ? "Imagen ilustrativa. El dije no está incluido." : "Illustration only. Pendant not included."}</p>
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
      </div>
    </section>
  );
}
