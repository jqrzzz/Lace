"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "@/components/StoreLink";
import { colorName, collectionName, displayPrice, productCopy, productName } from "@/lib/catalog-i18n";
import { useCart } from "@/lib/cart";
import type { Product } from "@/lib/products";
import type { Locale } from "@/lib/i18n";
import { track } from "@/lib/analytics";
import { studyFor } from "@/lib/veil-images";
import { remainingUnits } from "@/lib/storefront-catalog";
import FinishStudy from "@/components/shop/FinishStudy";
import s from "./Lookbook.module.css";

export default function Book({ products, initial, color, lang }: {
  products: Product[]; initial: number; color?: string; lang: Locale;
}) {
  const es = lang === "es";
  const slider = useRef<HTMLInputElement>(null);
  const [index, setIndex] = useState(initial);
  const [chosen, setChosen] = useState(color);
  const [detail, setDetail] = useState(20);
  const product = products[index];
  const variants = product.variants.filter(v => remainingUnits(v, 0));
  const variant = variants.find(v => v.color === chosen) ?? variants[0];
  const art = studyFor(product.slug, variant.color)!;
  const copy = productCopy(product, lang);
  const count = useCart(c => c.items.find(i => i.productId === product.id && i.color === variant.color)?.quantity ?? 0);
  const label = (n: number) => String(n).padStart(2, "0");

  function change(i: number, shade?: string) {
    const next = (i + products.length) % products.length;
    const url = new URL(window.location.href);
    url.searchParams.set("look", products[next].slug);
    if (shade) url.searchParams.set("color", shade);
    else url.searchParams.delete("color");
    window.history.replaceState(null, "", url);
    setIndex(next);
    setChosen(shade);
    if (next !== index || detail > 80) setDetail(20);
  }

  function add() {
    const cart = useCart.getState();
    if (!remainingUnits(variant, count)) { cart.openCart(); return; }
    cart.addItem({ productId: product.id, name: product.name, price: product.price, slug: product.slug,
      color: variant.color, stock: variant.stock, gradient: product.placeholder.gradient }, 1);
    track("add_to_cart", {item_id: product.slug, price: product.price, color: variant.color, quantity: 1, source: "lookbook"});
    cart.openCart();
  }

  return (
    <div className={s.entry}>
      <nav className={s.index} aria-label={es ? "Índice de velos" : "Index of veils"}>
        {products.map((item, i) => (
          <button key={item.id} aria-pressed={index === i} onClick={() => {
            change(i);
            if (window.matchMedia("(max-width:1080px)").matches) {
              slider.current?.focus({ preventScroll: true });
              slider.current?.scrollIntoView({ block: "center" });
            }
          }}>
            <Image src={studyFor(item.slug)?.src ?? ""} unoptimized alt="" width={60} height={75} />
            <span>{label(i + 1)}<strong>{productName(item.name, lang)}</strong></span>
          </button>
        ))}
      </nav>
      <figure className={s.canvas}>
        <div key={art.src} className={s.image}>
          <Image src={art.src} alt={art.alt(lang)} fill unoptimized priority />
          <div style={{clipPath:"inset(0 0 0 " + (100 - detail) + "%)"}} className={s.lace}>
            <Image src={art.detail} alt={art.caption[lang]} fill unoptimized />
          </div>
        </div>
        <div className={s.seam} style={{left:(100 - detail) + "%"}} aria-hidden="true"><span>‹ &nbsp; ›</span></div>
        <input ref={slider} type="range" min="0" max="100" value={100 - detail} aria-label={es ? "Comparar el velo con el encaje" : "Compare drape and lace"}
          aria-valuetext={(100 - detail) + (es ? "% de caída, " : "% drape, ") + detail + (es ? "% de detalle" : "% detail")} onChange={event => setDetail(100 - event.target.valueAsNumber)} />
        <figcaption>
          <button type="button" onClick={() => setDetail(detail === 0 ? 50 : 0)}>{es ? "Caída" : "Drape"}</button>
          <span>{es ? "Desliza para comparar" : "Slide to compare"}</span>
          <button type="button" onClick={() => setDetail(detail === 100 ? 50 : 100)}>{es ? "Encaje" : "Lace"}</button>
        </figcaption>
      </figure>
      <section className={s.info} aria-labelledby="veil-name">
        <div className={s.turn}>
          <button disabled={products.length === 1} onClick={() => change(index - 1)}>{es ? "Anterior" : "Previous"}</button>
          <span>
            {label(index + 1)}
            <span className={s.progress} aria-hidden="true">
              <span style={{ transform: "scaleX(" + (index + 1) / products.length + ")" }} />
            </span>
            <span className="sr-only"> / </span>
            {label(products.length)}
          </span>
          <button disabled={products.length === 1} onClick={() => change(index + 1)}>{es ? "Siguiente" : "Next"}</button>
        </div>
        <p className="studio-kicker">{collectionName(product.collection, lang)} &nbsp; / &nbsp; {copy.style}</p>
        <div aria-live="polite" aria-atomic="true">
          <h2 key={product.slug} id="veil-name">{copy.name}</h2>
          <p className={s.observation}>{art.caption[lang]}</p>
          <p className={s.price}>{displayPrice(product.price, lang)} · {colorName(variant.color, lang)}</p>
        </div>
        <div className={s.swatches}>
          {variants.map(v => <button key={v.color} aria-pressed={v.color === variant.color} onClick={() => change(index, v.color)}>
            <span style={{backgroundColor:v.colorHex}} />{colorName(v.color, lang)}
          </button>)}
        </div>
        <FinishStudy slug={product.slug} color={variant.color} />
        <div className={s.shopping}>
          <button className="studio-button" onClick={add}>
            {!remainingUnits(variant, count) ? es ? "Ver carrito" : "View cart" : product.preOrder ? es ? "Preventa" : "Pre-order" : es ? "Agregar al carrito" : "Add to cart"}
          </button>
          <Link className="studio-link" href={{pathname: "/product/" + product.slug, query: {color: variant.color}}}>
            {es ? "Ver el velo" : "View veil"}
          </Link>
        </div>
        <p className={s.note}>{es ? "Ilustraciones de referencia. El acercamiento muestra el encaje del modelo. Los tonos pueden variar." : "Illustrative portraits. The close-up shows this style’s lace pattern. Actual shades may vary."}</p>
      </section>
    </div>
  );
}
