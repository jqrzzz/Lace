import { useId } from "react";
import type { Edition } from "@/lib/traveler";
import type { Finish } from "./Pendant";

export const threads = {
  gold: { en: "Gold", es: "Oro", edge: "#552903", mid: "#bf7929", high: "#fff2bf" },
  silver: { en: "Silver", es: "Plata", edge: "#233246", mid: "#8497af", high: "#f5ffff" },
  rose: { en: "Rose gold", es: "Oro rosa", edge: "#702c29", mid: "#db8870", high: "#ffe7dc" },
  garnet: { en: "Garnet", es: "Granate", edge: "#3c091e", mid: "#9f224a", high: "#ffbbbc" },
};
export type Thread = keyof typeof threads;

// Each 3:2 macro contains the finished embroidery and engraved disc. Use one
// coordinate system for the magnifier and the color masks (576 × 384).
export const studies = {
  guadalajara: {
    motif: [250, 148, 1.72], disc: [423, 265.5, 44.7],
    seam: "M250 38a110 110 0 1 1 0 220a110 110 0 1 1 0-220M250 116a32 32 0 1 0 0 64a32 32 0 1 0 0-64",
    threshold: 61,
  },
  manila: {
    motif: [225, 160, 1.64], disc: [432, 242.5, 47.5],
    seam: "M125 106L198 76L229 45L258 90L309 124L268 175L277 193L332 178L303 240L238 250L210 275L120 236Z",
    threshold: 33,
  },
  nairobi: {
    motif: [247, 155, 1.78], disc: [445.7, 235, 41.3],
    seam: "M110 157Q119 110 253 77Q340 94 393 151L318 172L266 192L316 228H175L223 197L173 165Z",
    threshold: 46,
  },
  bogota: {
    motif: [247, 139, 1.59], disc: [464, 235, 48.3],
    seam: "M73 178L159 104L185 129L250 71L308 121L338 112L421 184L214 199Z",
    threshold: 6,
  },
} as const;

// The mesh shows between the stitches. Separate the original gold fibers
// from the ground by their green–blue difference, retaining their relief.
const dyes = {
  silver: "0 1.19 0 0 .01   0 1.22 0 0 .03   0 1.27 0 0 .05",
  rose:   "0 1.38 0 0 .10   0 1.12 0 0 -.07  0 1.09 0 0 -.07",
  garnet: "0 1.10 0 0 .05   0 1.10 0 0 -.38  0 1.06 0 0 -.22",
};

// Shadows, polished metal and the very brightest reflections need different
// tones. Map the existing relief through a palette rather than covering it.
const patina = {
  gold:   ["0 .44 .82 1 1", "0 .20 .50 .77 1", "0 .02 .10 .30 .94"],
  rose:   ["0 .49 .9 1 1", "0 .18 .48 .71 1", "0 .10 .37 .60 .99"],
  copper: ["0 .41 .78 1 1", "0 .12 .34 .60 1", "0 .04 .09 .28 .90"],
  silver: ["0 .20 .50 .80 1", "0 .21 .51 .81 1", "0 .25 .56 .86 1"],
};

export function ColorStudy({ edition, thread, finish }: { edition: Edition; thread: Thread; finish: Finish }) {
  const id = useId();
  const { seam, threshold, disc: [x, y, radius] } = studies[edition.slug];
  const [red, green, blue] = patina[finish];
  return (
    <>
      {thread !== "gold" && (
        <>
          <defs>
            <clipPath id={id + "-motif"}><path d={seam} /></clipPath>
            <filter id={id + "-tint"} colorInterpolationFilters="sRGB">
              <feColorMatrix values={`${dyes[thread]} 0 12 -12 0 ${-12 * threshold / 255}`} />
            </filter>
          </defs>
          <image width="576" height="384" href={edition.detail}
            clipPath={`url(#${id}-motif)`} filter={`url(#${id}-tint)`} />
        </>
      )}
      {finish !== edition.finish && (
        <>
          <defs>
            <clipPath id={id + "-disc"}><circle cx={x} cy={y} r={radius} /></clipPath>
            <filter id={id + "-finish"} colorInterpolationFilters="sRGB">
              <feColorMatrix type="saturate" values="0" />
              <feComponentTransfer>
                <feFuncR type="table" tableValues={red} />
                <feFuncG type="table" tableValues={green} />
                <feFuncB type="table" tableValues={blue} />
              </feComponentTransfer>
            </filter>
          </defs>
          <image width="576" height="384" href={edition.detail}
            clipPath={`url(#${id}-disc)`} filter={`url(#${id}-finish)`} />
        </>
      )}
    </>
  );
}
