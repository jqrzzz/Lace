import { useId, useLayoutEffect, useRef } from "react";
import s from "./Gift.module.css";

export const designs = [
  { id: "ivory", en: "Ivory", es: "Marfil" },
  { id: "rose", en: "Blush", es: "Rosa" },
  { id: "sage", en: "Sage", es: "Salvia" },
] as const;
export type PaperTone = (typeof designs)[number]["id"];

// Vector forms keep the foil frame sharp on 6 × 4 inch prints.
function Border({ tone }: { tone: PaperTone }) {
  const id = useId();
  const count = tone === "rose" ? 7 : 12;
  return (
    <svg viewBox="0 0 900 600" fill="none" className={s.border} aria-hidden>
      <defs>
        <linearGradient id={id + "foil"} x1="0" y1="0" x2="1" y2="0.6">
          <stop stopColor="#9d7431" />
          <stop offset=".28" stopColor="#dcb772" />
          <stop offset=".47" stopColor="#846020" />
          <stop offset=".7" stopColor="#e4bf76" />
          <stop offset="1" stopColor="#a37a3b" />
        </linearGradient>
        <g id={id + "leaf"} strokeWidth="1.4">
          <path d="M0 0 Q-1 -24 42 -47 Q40 -5 0 0Z M0 0 36 -40"/>
          <path d="M8 -9 10 -21 M16 -18 19 -30 M23 -26 26 -34 M10 -11 24 -15 M19 -21 30 -24"/>
        </g>
        <g id={id + "flower"} strokeWidth="1.4">
          {Array.from({ length: count }, (_, i) =>
            <path key={i} transform={"rotate(" + i * 360 / count + ")"} d={tone === "rose"
              ? "M0 -6 Q-32 -29 -13 -37 Q0 -47 10 -39 Q30 -36 0 -6 M0 -6 Q-10 -20 0 -32Q10 -20 0 -6"
              : "M0 -7 Q-13 -26 0 -45 Q13 -26 0 -7 M0 -7 V-34"} />)}
          <circle r="6" />
          <circle r="3" fill="currentColor" />
        </g>
        <g id={id + "spray"} strokeWidth="1.5">
          <path d="M195 48 Q145 48 89 89Q48 145 48 195 M110 75 Q149 60 162 84 Q167 95 157 98 C148 101 144 84 157 89 M75 110 Q60 149 84 162 Q95 167 98 157 C101 148 84 144 89 157"/>
          <use href={"#" + id + "leaf"} transform="translate(122 67) rotate(12) scale(.58)"/>
          <use href={"#" + id + "leaf"} transform="translate(66 122) rotate(-10) scale(.58 -0.58)"/>
          <use href={"#" + id + "leaf"} transform="translate(167 50) rotate(68) scale(.74)"/>
          <use href={"#" + id + "leaf"} transform="translate(50 169) rotate(118) scale(.74)"/>
          {tone === "sage" ?
            <g>
              <use href={"#" + id + "leaf"} transform="translate(81 81) rotate(-95) scale(.86)"/>
              <use href={"#" + id + "leaf"} transform="translate(84 83) rotate(-38) scale(.8)"/>
              <use href={"#" + id + "leaf"} transform="translate(84 83) rotate(-135) scale(.8)"/>
              <use href={"#" + id + "leaf"} transform="translate(94 94) rotate(92) scale(.6)"/>
            </g> : <use href={"#" + id + "flower"} transform="translate(81 81) scale(.86)"/>}
          <circle cx="214" cy="48" r="2"/>
          <circle cx="48" cy="214" r="2"/>
        </g>
      </defs>
      <g stroke={"url(#" + id + "foil)"}>
        <rect x="24" y="24" width="852" height="552" strokeWidth="1.8"/>
        <rect x="31" y="31" width="838" height="538" strokeDasharray="2 4" />
        <path d="M67 24 Q24 24 24 67 M231 48 H372 M528 48 H669 M231 552 H372 M528 552 H669"/>
      </g>
      <g stroke="currentColor">
        <use href={"#" + id + "spray"}/>
        <use href={"#" + id + "spray"} transform="translate(900 600) rotate(180)"/>
        <use href={"#" + id + "spray"} transform="translate(900 0) scale(-1 1)"/>
        <use href={"#" + id + "spray"} transform="translate(0 600) scale(1 -1)"/>
      </g>
    </svg>
  );
}

// Scale by rendered dimensions, including emoji and long unbroken names.
// Container units preserve the same proportions when printing at 6 × 4.
function Line({ text, part }: { text: string; part: "recipient" | "body" | "signature" }) {
  const el = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    const line = el.current;
    if (!line || !text) return;
    const fit = () => {
      if (!line.clientWidth || !line.clientHeight) return;
      line.style.removeProperty("--scale");
      for (let step = 19; step >= 5 && (line.scrollHeight > line.clientHeight || line.scrollWidth > line.clientWidth); step--) {
        line.style.setProperty("--scale", String(step / 20));
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(line);
    document.fonts.addEventListener("loadingdone", fit);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", fit);
    };
  }, [text]);
  return <p className={s[part]} ref={el} dir="auto">{text}</p>;
}

export default function Paper({ recipient, message, signature, tone }: {
  recipient: string; message: string; signature: string; tone: PaperTone;
}) {
  return (
    <div className={s.card} data-tone={tone}>
      <Border tone={tone} />
      <span className={s.mark} aria-hidden />
      <Line text={recipient} part="recipient" />
      <Line text={message} part="body" />
      <Line text={signature} part="signature" />
      <div className={s.imprint}>Lace <i>by</i> La Luz</div>
    </div>
  );
}
