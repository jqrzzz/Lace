"use client";

import Image from "next/image";
import { useRef } from "react";
import s from "./Album.module.css";

export default function Portrait({ es }: { es: boolean }) {
  const viewer = useRef<HTMLDialogElement>(null);
  const alt = es ? "Nuestra fundadora junto a su hermana en La Luz del Mundo" : "Our founder and her sister at La Luz del Mundo";
  const caption = es ? "Archivo familiar" : "Family archive";
  const open = es ? "Ampliar foto" : "Enlarge photo";

  return (
    <figure className={s.portrait}>
      <button type="button" className={s.print} aria-label={open} aria-haspopup="dialog" onClick={() => viewer.current?.showModal()}>
        <Image src="/images/founders.jpeg" width={1093} height={1457} preload
          alt={alt} sizes="(min-width: 1440px) 422px, (min-width: 821px) 31vw, 66vw" />
        <span>{open}</span>
      </button>
      <figcaption>{caption} · {es ? "Nuestra fundadora y su hermana" : "Our founder and her sister"}</figcaption>
      <dialog className={s.viewer} aria-label={caption} ref={viewer}
        onClick={event => { if (event.target === event.currentTarget) viewer.current?.close(); }}>
        <button type="button" onClick={() => viewer.current?.close()}>{es ? "Cerrar" : "Close"}</button>
        <Image src="/images/founders.jpeg" width={1093} height={1457} alt={alt} sizes="(min-width: 821px) 74vh, 94vw" />
      </dialog>
    </figure>
  );
}
