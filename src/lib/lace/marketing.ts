import { z } from "zod";
import { looksLikeCredential } from "@/lib/agent/sensitive";
import { localize, type Locale } from "@/lib/i18n";
import { absoluteUrl } from "@/lib/seo";

export const lines = ["Essentials", "Signature", "Limited", "Traveler"] as const;
export const channels = ["Email", "Social", "Journal"] as const;
export const stages = ["draft", "review", "approved", "archived"] as const;
export const stageNames = { draft: "Draft", review: "In review", approved: "Approved", archived: "Archived" };
export type Line = typeof lines[number];
export type Channel = typeof channels[number];
export type Stage = typeof stages[number];

const clean = (s: string) => !looksLikeCredential(s) && !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}<>]/u.test(s.replaceAll("\n", ""))
  && !/@|https?:\/\/|www\.|(?:\d[ ().+-]*){9}/i.test(s);
const subject = z.string().trim().min(3).max(120).refine(s => !s.includes("\n") && clean(s));
const body = z.string().trim().min(10).max(3000).refine(clean);
const schema = z.strictObject({
  id: z.uuid(), revision: z.number().int().min(0).max(2147483646),
  planned_on: z.iso.date().refine(day => /^[1-9]/.test(day)),
  collection: z.enum(lines), channel: z.enum(channels), stage: z.enum(stages),
  en_title: subject, es_title: subject, en_body: body, es_body: body,
});
export type Campaign = z.infer<typeof schema>;
export function parseCampaign(value: unknown) {
  const parsed = schema.safeParse(value);
  if (!parsed.success || (parsed.data.revision === 0 && parsed.data.stage !== "draft")) return null;
  return parsed.data;
}

const transitions: Record<Stage, Stage[]> = {
  draft: ["draft", "review", "archived"],
  review: ["draft", "approved"],
  approved: ["draft", "archived"],
  archived: ["draft"],
};
export function validChange(old: Campaign | undefined, next: Campaign) {
  if (!old) return next.stage === "draft" && next.revision === 0;
  if (old.id !== next.id || old.revision !== next.revision || !transitions[old.stage].includes(next.stage)) return false;
  return (old.stage === "draft" && next.stage === "draft") ||
    (Object.keys(old) as (keyof Campaign)[]).every(key => key === "stage" || old[key] === next[key]);
}

export const art = {
  Essentials: "/images/shop/luz-veil.webp",
  Signature: "/images/shop/rosa-dusty-rose.webp",
  Limited: "/images/shop/esperanza-warm-gold.webp",
  Traveler: "/images/traveler/cover.webp",
};
export function destination(line: Line, lang: Locale) {
  return localize(line === "Traveler" ? "/traveler" : "/shop?collection=" + line, lang);
}

// Only collection links are supplied by the application. These templates have
// no access to customer profiles, mailing lists, private stories or orders.
const themes = {
  Essentials: {
    en: ["The veil you reach for every week", "A single line of lace frames the face and ends just above the shoulders. In Essentials, the short cut lets you see the pattern against the light.", "The beauty of a simple edge"],
    es: ["El velo que eliges cada semana", "Una línea de encaje enmarca el rostro y termina justo arriba de los hombros. En Esenciales, la chalina corta deja ver el dibujo a contraluz.", "La belleza de un borde sencillo"],
  },
  Signature: {
    en: ["A rose in the lace", "Follow a single petal from the edge of the Rosa veil into the folds. The roses are woven through the fabric, so the pattern moves with you.", "How to read a floral border"],
    es: ["Una rosa entre el encaje", "Sigue un pétalo desde la orilla del velo Rosa hasta los pliegues. Las rosas están tejidas en la tela y se mueven contigo.", "Cómo mirar de cerca un borde floral"],
  },
  Limited: {
    en: ["When the light catches the thread", "Against warm ivory, a fine gold-toned thread follows the border of Esperanza. Notice how the edge changes as it turns toward the light.", "The changing light on Esperanza"],
    es: ["Cuando la luz toca el hilo", "Un hilo de tono dorado recorre la orilla del velo Esperanza sobre el marfil cálido. Mira cómo cambia el borde al acercarlo a la luz.", "La luz en el borde de Esperanza"],
  },
  Traveler: {
    en: ["Which city would you stitch?", "A sun for Guadalajara, a flower for Manila. Try a city name beside its symbol on a short chalina. Look closely at the hem for our engraved rosette pendant. These are illustrated design previews only.", "A city at the edge of a chalina"],
    es: ["¿Qué ciudad bordarías?", "Un sol para Guadalajara, una flor para Manila. Prueba el nombre de una ciudad junto a su símbolo en una chalina corta. Busca en la orilla el dije con nuestra roseta grabada. Son propuestas ilustradas, aún sin venta.", "Una ciudad en la orilla de una chalina"],
  },
};

export function compose(id: string, day: string, collection: Line, channel: Channel): Campaign {
  const { en, es } = themes[collection];
  const title = channel === "Journal" ? 2 : 0;
  const closing = channel === "Email"
    ? ["\n\nWith love,\nThe Lace by La Luz family", "\n\nCon cariño,\nLa familia de Lace by La Luz"]
    : channel === "Journal"
      ? ["\n\nLook closely at the curve of the last scallop. That small turn is where the maker decides how the lace will frame the face.",
        "\n\nObserva la curva de la última onda. En ese pequeño giro, quien termina el velo decide cómo enmarcará el rostro."]
      : ["", ""];
  return {
    id, planned_on: day, channel, collection, stage: "draft", revision: 0,
    en_title: en[title], es_title: es[title], en_body: en[1] + closing[0], es_body: es[1] + closing[1],
  };
}

export function handoff(item: Campaign, lang: Locale) {
  if (item.stage !== "approved" || item.revision < 1 || !parseCampaign(item)) throw new Error("Review the draft first.");
  return [lang === "en" ? item.en_title : item.es_title, lang === "en" ? item.en_body : item.es_body,
    absoluteUrl(destination(item.collection, lang))].join("\n\n");
}

export function calendarDays(month: string) {
  const start = new Date(month + "-01T00:00:00Z");
  const offset = start.getUTCDay();
  const count = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth()+1, 0)).getUTCDate();
  return Array.from({length: Math.ceil((count + offset) / 7) * 7}, (_, i) =>
    i < offset || i >= offset + count ? "" : month + "-" + String(i - offset + 1).padStart(2, "0"));
}

export function samples(today: string): Campaign[] {
  const month = today.slice(0, 7);
  return lines.map((line, i) => ({
    ...compose("00000000-0000-4000-8000-00000000000" + i, month + ["-04", "-11", "-18", "-25"][i], line, channels[i % 3]),
    stage: (["approved", "draft", "review", "draft"] as const)[i], revision: [3,1,2,1][i],
  }));
}

export function readSample(raw: string | null, fallback: Campaign[]) {
  if (!raw) return fallback;
  try {
    const rows = z.array(schema).parse(JSON.parse(raw));
    if (rows.every(row => row.revision > 0) && new Set(rows.map(row => row.id)).size === rows.length) return rows;
  } catch { /* Browser storage may have been cleared or modified. */ }
  return fallback;
}
