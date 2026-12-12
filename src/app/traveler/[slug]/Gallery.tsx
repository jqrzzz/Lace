"use client";

import Image from "next/image";
import { useState } from "react";
import { Printer } from "lucide-react";
import type { Edition } from "@/lib/traveler";

export function PrintCard() {
  return <button className="studio-link" onClick={() => window.print()}><Printer /> Print keepsake card</button>;
}

const views = ["Embroidery", "Drape", "Woven label"] as const;

export default function Gallery({ edition }: { edition: Edition }) {
  const [view, setView] = useState<typeof views[number]>("Embroidery");
  const portrait = view === "Drape";
  const label = view === "Woven label";
  return (
    <figure>
      <div className="edition-art">
        <Image src={portrait ? edition.portrait : edition.detail}
          unoptimized fill loading="eager" className="object-cover"
          style={{ objectPosition: portrait ? "81% center" : "center" }}
          alt={portrait ? `${edition.city} veil draped over the head and shoulders` : `${edition.motif} embroidery on ${edition.color.toLowerCase()} lace`} />
        {label && (
          <div className="label-preview">
            <Image src={`/brand/${edition.slug}-label.svg`} width={540} height={160} unoptimized
              alt={`Lace by La Luz woven label, number ${edition.number}, ${edition.city}`} />
          </div>
        )}
      </div>
      <div className="gallery-controls">
        {views.map(option => (
          <button key={option} aria-pressed={view === option} onClick={() => setView(option)}>{option}</button>
        ))}
      </div>
      <figcaption className="text-xs text-warm-gray leading-relaxed" aria-live="polite">
        {label
          ? "Label concept · A numbered strip of ivory ribbon sewn inside the hem. The number identifies the city edition."
          : "Concept images · Final colors and embroidery may vary."}
      </figcaption>
    </figure>
  );
}
