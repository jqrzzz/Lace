import { answerText, FAQ } from "./knowledge";

export type DemoContext = "agent" | "concierge";

const conciergeDefault =
  "I can help with the Traveler Collection, veil sizing, care, gifting, shipping or returns. For personal help, reach our team at /contact.";

export function getDemoReply(context: DemoContext, userText: string): string {
  if (context === "agent") return "Open Quick answers in Ask Vela to check your reports. No action was taken.";
  const normalized = userText.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const question = FAQ.find((entry) => entry.match.test(normalized));
  return question ? answerText(question) : conciergeDefault;
}
