"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Globe, MapPin } from "lucide-react";
import { EDITIONS } from "@/lib/traveler";

export default function Hero() {
  const [index, setIndex] = useState(0);
  const touchStart = useRef<number | null>(null);
  const edition = EDITIONS[index];
  const step = (delta: number) => setIndex((i) => (i + delta + EDITIONS.length) % EDITIONS.length);

  return (
    <section className="traveler-hero" aria-label="Traveler Collection" aria-roledescription="carousel"
      onTouchStart={(event) => { touchStart.current = event.touches[0].clientX; }}
      onTouchEnd={(event) => {
        if (touchStart.current === null) return;
        const distance = touchStart.current - event.changedTouches[0].clientX;
        if (Math.abs(distance) > 60) step(Math.sign(distance));
        touchStart.current = null;
      }}
    >
      <div className="campaign-image">
        <Image src={edition.portrait} alt={`${edition.city} concept in ${edition.color.toLowerCase()} lace`}
          key={edition.slug} fill unoptimized fetchPriority="high" loading="eager" />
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
        </div>
        <div className="campaign-caption" aria-live="polite" aria-atomic="true">
          <Link href={edition.href} aria-label={`View ${edition.city} design`}>
            <MapPin size={17} strokeWidth={1.6}/>
            {edition.city}, {edition.country}
          </Link>
        </div>
      </div>
    </section>
  );
}
