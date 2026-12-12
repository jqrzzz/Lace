// Keep these short prompts answerable with or without a live model.
const travelerChips = [
  "Which cities inspired the Traveler Collection?",
  "How do I save a design?",
  "Can I suggest a church?",
];
const veilChips = [
  "How big are the veils?",
  "How do I care for my veil?",
  "What colors are available?",
];
const orderChips = [
  "What does shipping cost?",
  "Can I exchange my veil?",
  "Can I send a veil as a gift?",
];
const missionChips = [
  "Who receives the gifted veils?",
  "Can I donate extra veils?",
  "Tell me about the Centennial Edition",
];

export function pickFollowups(
  lastUserText: string,
  lastAssistantText: string,
): string[] {
  const topic = lastAssistantText.toLowerCase();
  let chips = [
    "Tell me about the Traveler Collection",
    "How fast is shipping?",
    "How does gifting work?",
  ];
  if (topic.includes("/traveler") || topic.includes("traveler passport")) {
    chips = travelerChips;
  } else if (/\b(ship|shipping|delivery|return|exchange|gift)\b/.test(topic)) {
    chips = orderChips;
  } else if (/\b(gifted|sister|centennial)\b/.test(topic)) {
    chips = missionChips;
  } else if (/\b(lace|drape|colors|style|size)\b/.test(topic)) {
    chips = veilChips;
  }

  return chips.filter((chip) => chip !== lastUserText);
}
