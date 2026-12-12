"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import s from "./ThreadFilm.module.css";

// Load the film only when the visitor reaches it or asks to play. A user's
// pause takes precedence over intersection and visibility changes.
export default function ThreadFilm({ lang }: { lang: Locale }) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const pause = useRef(false);
  const es = lang === "es";

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const data = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    let visible = false;
    const update = () => {
      if (!visible || document.hidden || reduce.matches || data?.saveData || pause.current) el.pause();
      else void el.play().catch(() => {});
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }, { threshold: .18 });
    observer.observe(el);
    document.addEventListener("visibilitychange", update);
    reduce.addEventListener("change", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      reduce.removeEventListener("change", update);
    };
  }, []);

  return (
    <figure className={s.film}>
      <video ref={video} width={1152} height={648} muted playsInline loop preload="none"
        aria-label={es ? "Animación de la roseta dorada sobre tela color vino, sin sonido" : "Silent animation of the gold rosette on wine-colored fabric"}
        poster="/images/craft/rosette.webp" src="/images/craft/rosette.mp4"
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => setFailed(true)} />
      <figcaption>
        <span>{es ? "Estudio del hilo · Animación" : "Thread study · Animation"}</span>
        {!failed && <button onClick={() => {
          const el = video.current;
          if (!el) return;
          pause.current = !el.paused;
          if (pause.current) el.pause();
          else void el.play().catch(() => {});
        }}>{playing ? es ? "Pausar" : "Pause" : es ? "Reproducir" : "Play"}</button>}
      </figcaption>
    </figure>
  );
}
