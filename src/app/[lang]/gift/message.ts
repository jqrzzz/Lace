import { GIFT_MESSAGE_MAX } from "@/lib/cart";
import type { Locale } from "@/lib/i18n";

type Greeting = "For" | "Para";
export type DedicationFields = { to: string; message: string; from: string; greeting?: Greeting };
export const NAME_LIMIT = 42;
export const blank = { to: "", message: "", from: "" };

// Store only the three visible lines in the existing cart field. Stripe
// flattens whitespace, so never rely on line breaks to convey punctuation.
export function dedication(fields: DedicationFields, lang: Locale) {
  const to = fields.to.trim();
  const from = fields.from.trim();
  const greeting = fields.greeting ?? (lang === "es" ? "Para" : "For");
  const recipient = to ? greeting + " " + to + "," : "";
  const message = fields.message.replace(/\s+/g, " ").trim();
  const signature = from ? "— " + from : "";
  const note = [recipient, message, signature].filter(Boolean).join("\n");
  const remaining = GIFT_MESSAGE_MAX - note.length;
  return { recipient, message, signature, note, remaining, ready: Boolean(message) && remaining >= 0 };
}

// Keep the original language of a note even if a shopper switches storefronts.
// Only interpret the lines of a structured dedication. Freeform cart notes
// remain editable as one message.
export function readNote(note: string): DedicationFields {
  const lines = note.split("\n");
  const first = /^(For|Para) (.+),$/.exec(lines[0]);
  if (first) lines.shift();
  const last = /^— (.+)$/.exec(lines.at(-1) ?? "");
  if (last) lines.pop();
  if (lines.length === 1 && lines[0].trim() &&
      (first?.[2].length ?? 0) <= NAME_LIMIT && (last?.[1].length ?? 0) <= NAME_LIMIT) {
    return { to: first?.[2] ?? "", message: lines[0], from: last?.[1] ?? "", greeting: first?.[1] as Greeting | undefined };
  }
  return { ...blank, message: note };
}

export const suggestions = [
  {
    en: ["Gratitude", "You taught me how to fold my first veil. I still think of you every time I smooth the lace."],
    es: ["Gratitud", "Tú me enseñaste a doblar mi primer velo. Todavía pienso en ti cada vez que aliso el encaje."],
  },
  {
    en: ["Birthday", "Happy birthday. May this year bring you many mornings with the people you love beside you."],
    es: ["Cumpleaños", "Feliz cumpleaños. Que este año te regale muchas mañanas junto a las personas que amas."],
  },
  {
    en: ["Blessing", "May you feel close to God each time you put on this veil. You are always in my prayers."],
    es: ["Bendición", "Que sientas a Dios cerca cada vez que te pongas este velo. Siempre estás en mis oraciones."],
  },
] as const;
