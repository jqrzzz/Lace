"use client";

import { useRef, useState } from "react";
import Link from "@/components/StoreLink";
import { GIFT_MESSAGE_MAX, useCart } from "@/lib/cart";
import type { Locale } from "@/lib/i18n";
import { blank, dedication, NAME_LIMIT, readNote, suggestions, type DedicationFields } from "./message";
import Paper, { designs, type PaperTone } from "./Paper";
import s from "./Gift.module.css";

export default function Dedication({ lang }: { lang: Locale }) {
  const es = lang === "es";
  const cart = useCart();
  const saved = cart.isGift ? cart.giftMessage : "";
  const [text, setText] = useState<DedicationFields>(blank);
  const [undo, setUndo] = useState<DedicationFields | null>(null);
  const [tone, setTone] = useState<PaperTone>("ivory");
  const [sealed, setSealed] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const { recipient, message, signature, note, ready, remaining } = dedication(text, lang);
  const sample = !note;
  const applied = ready && note === saved;
  const paper = designs.find(item => item.id === tone)!;

  function change(fields: DedicationFields, reversible = false) {
    setUndo(reversible && note ? text : null);
    setSealed(false);
    setText(fields);
  }

  function apply() {
    if (!ready || applied) return;
    cart.setIsGift(true);
    cart.setGiftMessage(note);
  }

  return (
    <section className={s.studio} aria-labelledby="gift-title">
      <header className={s.intro}>
        <p className="studio-kicker">{es ? "Papelería de La Luz" : "La Luz stationery"}</p>
        <h1 id="gift-title">{es ? <>Unas palabras <em>para ella</em></> : <>A few words <em>for her</em></>}</h1>
        <p>{es
          ? "Dedícale una tarjeta para guardar entre los pliegues de su velo."
          : "Make a card for her to keep tucked into the folds of her veil."}</p>
      </header>

      <div className={s.preview}>
        <div id="stationery" className={s.table} data-tone={tone} data-sealed={sealed}>
          <div className={s.sleeve}>
            <div className={s.envelope} aria-hidden="true">
              <div className={s.fold} />
              <div className={s.flap}>
                <span className={s.seal} />
              </div>
            </div>
            <Paper tone={tone} recipient={recipient || (es ? "Para ti" : "For you")}
              message={sample ? suggestions[0][lang][1] : message}
              signature={sample ? es ? "Con cariño" : "With love" : signature} />
          </div>
          {sealed && <button type="button" className={s.unseal} onClick={() => { setSealed(false); toggle.current?.focus({preventScroll: true}); }}>
            {es ? "Abrir el sobre" : "Open envelope"}
          </button>}
        </div>
        <div className={s.legend}>
          <p>{sample ? es ? "Ejemplo" : "Sample" : paper[lang]} · 6 × 4 {es ? "pulg." : "in"}</p>
          <button ref={toggle} type="button" aria-controls="stationery" className="studio-link" onClick={() => setSealed(!sealed)}>
            {sealed ? es ? "Ver la tarjeta" : "View card" : es ? "Cerrar el sobre" : "Seal the envelope"}
          </button>
        </div>
      </div>

      <div className={s.edit}>
        <fieldset>
          <legend>{es ? "Elige el papel" : "Choose your paper"}</legend>
          <div className={s.tones}>
            {designs.map(item => (
              <button key={item.id} type="button" aria-pressed={tone === item.id}
                data-tone={item.id} onClick={() => { setTone(item.id); setSealed(false); }}>
                <span aria-hidden="true" />{item[lang]}
              </button>
            ))}
          </div>
        </fieldset>
        <div className={s.names}>
          <label>{es ? "Para" : "To"}
            <input autoComplete="off" value={text.to} maxLength={NAME_LIMIT}
              onChange={event => change({ ...text, to: event.target.value, greeting: undefined })}
              placeholder={es ? "Ej. Mamá" : "e.g. Mom"} />
          </label>
          <label>{es ? "De" : "From"}
            <input autoComplete="off" value={text.from} maxLength={NAME_LIMIT}
              onChange={event => change({ ...text, from: event.target.value })}
              placeholder={es ? "Tu nombre" : "Your name"} />
          </label>
        </div>
        <label>
          {es ? "Tu dedicatoria" : "Your dedication"}
          <textarea rows={3} autoComplete="off" maxLength={GIFT_MESSAGE_MAX} value={text.message}
            placeholder={es ? "Escribe un recuerdo o elige una idea." : "Share a memory or choose a suggestion."}
            aria-describedby="gift-limit" aria-invalid={remaining < 0}
            onChange={event => change({ ...text, message: event.target.value })} />
        </label>
        <div className={s.hints}>
          <div role="group" aria-label={es ? "Ideas para tu mensaje" : "Suggested messages"}>
            {suggestions.map(item => (
              <button key={item.en[0]} type="button" onClick={() => change({ ...text, message: item[lang][1] }, true)}>
                {item[lang][0]}
              </button>
            ))}
          </div>
          <span id="gift-limit" className={remaining < 0 ? s.warning : undefined}>
            {note.length}/{GIFT_MESSAGE_MAX}
          </span>
        </div>
        {remaining < 0 && <p className={s.warning} role="alert">{es
          ? "Reduce el texto a 250 caracteres, incluidos los nombres."
          : "Shorten the note to 250 characters, including the names."}</p>}
        <div className={s.tools}>
          {!!saved && !applied && <button type="button" onClick={() => change(readNote(saved), true)}>
            {es ? "Usar mensaje del carrito" : "Load cart note"}
          </button>}
          {undo && <button type="button" onClick={() => change(undo)}>{es ? "Deshacer" : "Undo"}</button>}
          {!sample && <button type="button" onClick={() => change(blank, true)}>{es ? "Borrar texto" : "Clear text"}</button>}
        </div>
        <div className={s.actions}>
          {!sample && <button type="button" className={"studio-link " + s.review}
            onClick={() => {
              setSealed(false);
              toggle.current?.focus({preventScroll: true});
              document.getElementById("stationery")?.scrollIntoView({ block: "center" });
            }}>{es ? "Ver la tarjeta" : "Preview card"}</button>}
          <button type="button" className="studio-button" disabled={!ready} onClick={() => window.print()}>
            {es ? "Imprimir o guardar PDF" : "Print or save PDF"}
          </button>
          {!applied && <button type="button" className="studio-link" disabled={!ready} onClick={apply}>
            {saved ? es ? "Reemplazar mensaje del carrito" : "Replace cart note" : es ? "Usar en el carrito" : "Use as cart note"}
          </button>}
        </div>
        <div role="status">
          {applied && (
            <p className={s.saved}>
              {es ? "Mensaje guardado en tu carrito." : "Note saved in your cart."}{" "}
              <Link href={cart.items.length ? "/cart" : "/shop"}>
                {cart.items.length ? es ? "Ver carrito" : "Review cart" : es ? "Elegir velo" : "Choose a veil"}
              </Link>
            </p>
          )}
        </div>
        <p className={s.note}>{es
          ? "La tarjeta es para imprimir en casa. Si usas el mensaje en tu carrito, guardamos solo el texto en este navegador y lo enviamos con tu pedido al iniciar el pago."
          : "Print the card at home. When you use it as a cart note, only the text is saved in this browser and sent with your order when you start checkout."}</p>
        <details>
          <summary>{es ? "Cómo imprimir tu tarjeta" : "Printing instructions"}</summary>
          <p className={s.note}>{es
            ? "Usa papel carta o A4 a escala del 100 %. Activa los gráficos de fondo y desactiva los encabezados y pies de página. Recorta la tarjeta dejando un margen alrededor del marco."
            : "Use letter or A4 paper at 100% scale. Turn on background graphics and turn off headers and footers. Trim the card leaving a small margin around the frame."}</p>
        </details>
      </div>
    </section>
  );
}
