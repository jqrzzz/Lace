"use client";

import { useRef } from "react";
import { useLocale } from "@/components/LocaleProvider";
import Pendant, { finishFor, finishes } from "@/components/traveler/Pendant";
import { studyFor } from "@/lib/veil-images";
import s from "./FinishStudy.module.css";

export default function FinishStudy({ slug, color }: { slug: string; color?: string }) {
  const lang = useLocale();
  const es = lang === "es";
  const sample = useRef<HTMLDialogElement>(null);
  if (!color || !studyFor(slug)) return null;
  const finish = finishFor(color);
  const label = finishes[finish][lang];
  const title = es ? "Dije de roseta" : "Rosette pendant";
  const proposal = es ? "Propuesta de diseño. El dije no está incluido." : "Design preview. Pendant not included.";

  return (
    <>
      <button type="button" className={s.preview} aria-haspopup="dialog" onClick={() => sample.current?.showModal()}>
        <Pendant key={finish} finish={finish} className={s.mini} />
        <span>
          <span className={s.name}>{title} · {label}</span>
          <span>{proposal}</span>
        </span>
      </button>
      <dialog ref={sample} className={s.dialog} aria-label={title} onCancel={e => e.stopPropagation()}
        onClick={e => { if (e.target === sample.current) sample.current?.close(); }}>
        <div>
          <button type="button" onClick={() => sample.current?.close()}>{es ? "Cerrar" : "Close"}</button>
          <div className={s.velvet}
            onPointerMove={e => {
              const rect = e.currentTarget.getBoundingClientRect();
              const position = (e.clientX - rect.left) / rect.width;
              e.currentTarget.style.setProperty("--pendant-glide", String(2 * position - 1));
            }}
            onPointerLeave={e => e.currentTarget.style.removeProperty("--pendant-glide")}>
            <Pendant finish={finish} className={s.disc} />
          </div>
          <div className={s.caption}>
            <p>{label} &nbsp; · &nbsp; 19 mm</p>
            <h3>{title}</h3>
            <p>{es
              ? "El diseño lleva nuestra flor grabada en un disco pulido. Dos puntadas por los ojillos lo mantienen pegado a la orilla reforzada del encaje."
              : "Our flower is engraved on a polished disc. Two stitches through tiny eyelets hold it flat against the reinforced lace edge."}</p>
            <p>{proposal}</p>
          </div>
        </div>
      </dialog>
    </>
  );
}
