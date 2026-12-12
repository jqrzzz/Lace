import { useId } from "react";
import s from "./Pendant.module.css";

export const finishes = {
  gold: { en: "Gold", es: "Oro", deep: "#542706", shade: "#a36620", body: "#e6ac53", light: "#ffe09c", white: "#fff8d5" },
  rose: { en: "Rose gold", es: "Oro rosa", deep: "#5f2315", shade: "#bc6d55", body: "#f0ab91", light: "#ffd1b8", white: "#fff6ef" },
  silver: { en: "Silver", es: "Plata", deep: "#222633", shade: "#666777", body: "#b8becb", light: "#e1e5ed", white: "#ffffff" },
  copper: { en: "Copper", es: "Cobre", deep: "#4b160b", shade: "#963e1a", body: "#d6793c", light: "#ffb67c", white: "#ffe6c8" },
};
export type Finish = keyof typeof finishes;

// Accept both catalog and display names. The same lace should receive the
// same finish when the visitor changes the storefront language.
export function finishFor(color: string): Finish {
  if (/white|snow|periwinkle|lavend|blanc|nieve|lavanda/i.test(color)) return "silver";
  if (/blush|pink|rose|rosa|rubor/i.test(color)) return "rose";
  if (/olive|oliv[oa]/i.test(color)) return "copper";
  return "gold";
}

// The recessed engraving uses the actual La Luz artwork. Each instance
// needs its own paint servers, including when a second copy is printed.
export default function Pendant({ finish, className }: { finish: Finish; className?: string }) {
  const id = useId();
  const paint = (name: string) => `url(#${id}-${name})`;
  const { deep, shade, body, light, white } = finishes[finish];
  return (
    <svg className={className} viewBox="0 0 110 110" data-finish={finish} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id + "-rim"} x1="0" y1=".05" x2=".85" y2=".96">
          {[deep, light, white, shade, deep, body, white, light, shade, deep, light, white, shade].map((color, i) => (
            <stop key={i} offset={i / 12} stopColor={color} />
          ))}
        </linearGradient>
        <linearGradient id={id + "-plate"} x1=".2" y1=".05" x2=".86" y2=".82">
          <stop stopColor={shade} />
          <stop offset=".12" stopColor={body} />
          <stop offset=".27" stopColor={light} />
          <stop offset=".39" stopColor={white} />
          <stop offset=".51" stopColor={light} />
          <stop offset=".7" stopColor={body} />
          <stop offset=".84" stopColor={shade} />
          <stop offset="1" stopColor={light} />
        </linearGradient>
        <linearGradient id={id + "-flame"} x1="0" y1=".18" x2="1" y2=".8">
          <stop stopColor={deep} stopOpacity="0" />
          <stop offset=".28" stopColor={shade} stopOpacity=".13" />
          <stop offset=".46" stopColor={white} stopOpacity="0" />
          <stop offset=".56" stopColor={white} stopOpacity=".9" />
          <stop offset=".7" stopColor={white} stopOpacity="0" />
          <stop offset=".88" stopColor={deep} stopOpacity=".17" />
          <stop offset="1" stopColor={deep} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id + "-cut"} x1="0" y1=".75" x2="1" y2=".2">
          <stop stopColor={shade} />
          <stop offset=".16" stopColor={deep} />
          <stop offset=".4" stopColor={shade} />
          <stop offset=".67" stopColor={deep} />
          <stop offset=".88" stopColor={body} />
          <stop offset="1" stopColor={deep} />
        </linearGradient>
        <radialGradient id={id + "-shadow"}>
          <stop offset=".75" stopColor="#28130a" stopOpacity=".86" />
          <stop offset=".9" stopColor="#28130a" stopOpacity=".49" />
          <stop offset="1" stopColor="#28130a" stopOpacity="0" />
        </radialGradient>
        <pattern id={id + "-satin"} width="1" height="1.35" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)">
          <path d="M0 0H1" stroke={deep} strokeWidth=".21" strokeOpacity=".19" />
          <path d="M0 .35H1" stroke={white} strokeWidth=".3" strokeOpacity=".27" />
        </pattern>
        <mask id={id + "-seal"} style={{ maskType: "alpha" }}>
          <image href="/brand/rosette.svg" x="14" y="14" width="82" height="82" />
        </mask>
        <clipPath id={id + "-surface"}><circle cx="55" cy="55" r="46.8" /></clipPath>
        <g id={id + "-eye"}>
          <circle cx="13.5" cy="55" r="3.35" fill={paint("rim")} />
          <circle cx="13.5" cy="55" r="2.6" fill={deep} />
          <path d="M13 55Q5 51 1 54M13 56Q6 53 2 56" fill="none" stroke={deep} strokeWidth="1.8" />
          <path d="M13.5 54.55Q5 50.5 1 53.5M13.5 56Q6 53 2 56" fill="none" stroke={paint("plate")} strokeWidth="1.3" />
        </g>
      </defs>

      <ellipse cx="56" cy="57" rx="54" ry="53" fill={paint("shadow")} />
      <circle cx="55" cy="56.1" r="48" fill={deep} />
      <circle cx="55" cy="55" r="47.8" fill={paint("rim")} stroke={deep} strokeWidth=".33" />
      <circle cx="55" cy="55" r="45.6" fill={paint("plate")} stroke={white} strokeWidth=".64" />
      <circle cx="55" cy="55" r="45.3" fill={paint("satin")} />
      <circle cx="55" cy="55" r="40" fill="none" stroke={paint("rim")} strokeWidth=".62" />
      <circle cx="55" cy="55" r="39.4" fill="none" stroke={white} strokeOpacity=".82" strokeWidth=".35" />
      <g clipPath={paint("surface")}>
        <rect className={s.reflection} x="-10" y="-24" width="130" height="155" fill={paint("flame")} />
      </g>
      <g transform="translate(.16 .7)">
        <rect mask={paint("seal")} width="110" height="110" fill={white} />
      </g>
      <rect mask={paint("seal")} width="110" height="110" fill={paint("cut")} />
      <g clipPath={paint("surface")}>
        <path className={s.glint} d="M17 -10L-28 122" stroke="#fff" strokeWidth="9" opacity="0" />
      </g>
      <use href={"#" + id + "-eye"} />
      <use href={"#" + id + "-eye"} transform="translate(110) scale(-1 1)" />
    </svg>
  );
}
