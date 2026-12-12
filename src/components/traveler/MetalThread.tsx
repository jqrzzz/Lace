import { useId } from "react";
import type { Edition } from "@/lib/traveler";

export const threads = {
  gold: { en: "Gold", es: "Oro", edge: "#552903", mid: "#bf7929", high: "#fff2bf" },
  silver: { en: "Silver", es: "Plata", edge: "#233246", mid: "#8497af", high: "#f5ffff" },
  rose: { en: "Rose gold", es: "Oro rosa", edge: "#702c29", mid: "#db8870", high: "#ffe7dc" },
  garnet: { en: "Garnet", es: "Granate", edge: "#3c091e", mid: "#9f224a", high: "#ffbbbc" },
};
export type Thread = keyof typeof threads;

// Limit the tint to each motif, clear of the scallops. Inside these bounds,
// the difference between green and blue separates gold from the ground.
// These thresholds are sampled on the four original 758 × 502 illustrations.
const masks = {
  guadalajara: { path: "M232 209Q239 145 284 112L319 130L315 94Q385 40 477 105Q578 211 464 313Q359 397 259 291Z", threshold: 35 },
  manila: { path: "M263 156L382 89L477 171L438 236L523 240L464 316L359 358L276 322L262 260L315 260Z", threshold: 28 },
  nairobi: { path: "M188 211Q201 130 388 89Q532 109 592 192L430 229L484 307H283L346 236Z", threshold: 35 },
  bogota: { path: "M177 245L269 139L324 157L393 95L477 146L514 142L617 243L347 268Z", threshold: 10 },
};

// Remap the luminance of the thread, preserving shadows and individual highlights.
const tones = {
  silver: "0 1.2 0 0 -.01   0 1.23 0 0 0   0 1.26 0 0 .02",
  rose:   "0 1.32 0 0 .09   0 1.05 0 0 -.09  0 .98 0 0 -.10",
  garnet: "0 1.06 0 0 .04   0 1.08 0 0 -.34  0 .95 0 0 -.17",
};

export function MetalThread({ edition, thread }: { edition: Edition; thread: Exclude<Thread, "gold"> }) {
  const id = useId();
  const { path, threshold } = masks[edition.slug];
  return (
    <>
      <defs>
        <clipPath id={id + "-motif"}><path d={path} /></clipPath>
        <filter id={id + "-tint"} colorInterpolationFilters="sRGB">
          <feColorMatrix values={`${tones[thread]} 0 14 -14 0 ${-14 * threshold / 255}`} />
        </filter>
      </defs>
      <image width={758} height={502} href={edition.detail}
        clipPath={`url(#${id}-motif)`} filter={`url(#${id}-tint)`} />
    </>
  );
}
