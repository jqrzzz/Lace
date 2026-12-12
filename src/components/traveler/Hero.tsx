"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Globe, Pause, Play } from "lucide-react";
import { EDITIONS } from "@/lib/traveler";

const INTERVAL = 8500;

export default function Hero() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const hero = useRef<HTMLElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const edition = EDITIONS[index];

  function step(delta: number) {
    setPlaying(false);
    setIndex((i) => (i + delta + EDITIONS.length) % EDITIONS.length);
  }

  useEffect(() => {
    const el = hero.current;
    if (!el || !playing) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let timer: number | undefined;
    function schedule() {
      window.clearInterval(timer);
      if (!visible || document.hidden || reduced.matches) return;
      timer = window.setInterval(() => setIndex(i => (i + 1) % EDITIONS.length), INTERVAL);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.35;
      schedule();
    }, { threshold: [0.35] });
    observer.observe(el);
    reduced.addEventListener("change", schedule);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      observer.disconnect();
      window.clearInterval(timer);
      reduced.removeEventListener("change", schedule);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [playing]);

  return (
    <section ref={hero} className="traveler-hero" data-playing={playing} aria-label="Traveler Collection" aria-roledescription="carousel"
      onFocus={e => { if (e.target.matches(":focus-visible")) setPlaying(false); }}
      onKeyDown={event => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          step(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
      onTouchStart={event => {
        const touch = event.touches[0];
        touchStart.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
      }}
      onTouchEnd={event => {
        if (!touchStart.current) return;
        const touch = event.changedTouches[0];
        const dx = touchStart.current.x - touch.clientX;
        const dy = touchStart.current.y - touch.clientY;
        if (Math.abs(dx) > Math.max(60, Math.abs(dy) * 1.4)) step(Math.sign(dx));
        touchStart.current = null;
      }}
    >
      <div className="campaign-image">
        {EDITIONS.map((item, i) => (
          <Image key={item.slug} src={item.portrait}
            alt={i === index ? `${item.city} concept in ${item.color.toLowerCase()} lace` : ""}
            aria-hidden={i !== index}
            fill unoptimized fetchPriority={i === 0 ? "high" : "low"} loading="eager" />
        ))}
      </div>
      <div className="campaign-inner">
        <div className="campaign-copy">
          <div className="studio-kicker"><Globe size={17} strokeWidth={1.4} /> Veils of the world <span /></div>
          <h1>The Traveler<br /><em>Collection</em></h1>
          <p>Lace veils inspired by church communities around the world, each with a little piece of home stitched in gold.</p>
          <Link className="studio-button" href="/traveler">Explore the collection <ArrowRight size={19} strokeWidth={1.5} /></Link>
        </div>
        <div className="campaign-controls">
          <button aria-label="Previous destination" onClick={() => step(-1)}><ChevronLeft /></button>
          <div aria-hidden="true" className="campaign-progress">
            {edition.number}
            <div><span style={{ width: `${(index + 1) * 100 / EDITIONS.length}%` }} /></div>
            {String(EDITIONS.length).padStart(2, "0")}
          </div>
          <button aria-label="Next destination" onClick={() => step(1)}><ChevronRight /></button>
          <button className="campaign-play" aria-label={playing ? "Pause slideshow" : "Play slideshow"}
            onClick={() => setPlaying(value => !value)}>
            {playing ? <Pause /> : <Play />}
          </button>
        </div>
        <div className="campaign-caption" aria-live={playing ? "off" : "polite"} aria-atomic="true">
          <Link href={edition.href} aria-label={`View ${edition.city} design`} onMouseEnter={() => setPlaying(false)}>
            <Image key={edition.slug} src={edition.detail} width={54} height={54} unoptimized alt="" />
            <span key={edition.city}>
              <span>{edition.city}, {edition.country}</span>
              <small>{edition.motif} · {edition.color}</small>
            </span>
            <ArrowUpRight size={18} strokeWidth={1.5} />
          </Link>
        </div>
      </div>
    </section>
  );
}
