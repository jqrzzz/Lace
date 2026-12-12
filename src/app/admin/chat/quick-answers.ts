// Local questions choose a report already present in this page. This module
// has no chat, mutation, persistence, search or provider dependencies.
export type Topic = "sales" | "shipping" | "giving" | "stock" | "demand" | "review" | "help" | "blocked";
export type Period = "week" | "day" | "yesterday" | "fortnight";
export type Answer = { id: Topic; period?: Period };

export function answerFor(input: string, owner = false): Answer {
  const q = input.trim().toLowerCase().replace(/[’']/g, "").replace(/[-_]/g, " ").replace(/\s+/g, " ");
  if (/\b(refund\w*|approve|pay|charge|send|email|edit|delete|cancel|update|create|write|draft|assign|mark|purchase|archive|change|place an order|order \d+|buy \d+)\b/.test(q)) {
    return { id: "blocked" };
  }
  if (owner && /\b(profit\w*|margin\w*|contribution\w*|trial price|retail|production|batches|workflow|gift stages?|gifts? (in transit|shipped|delivered|owed))\b/.test(q)) {
    return { id: "review" };
  }
  if (/\b(forecast\w*|demand|restock\w*|reorder\w*|replenish\w*|lead time|should (i|we) (buy|order))\b/.test(q)) {
    return { id: "demand" };
  }
  if (/\b(gifts?|gifted|giving|mission|matched|matching|donat\w*|communities|community)\b/.test(q)) {
    return { id: "giving" };
  }
  if (/\b(stock|inventory|low|sold out|running out|skus?|shortages?|on hand)\b/.test(q)) {
    return { id: "stock" };
  }
  if (/\b(profit\w*|margin\w*|expenses?|earnings|cost\w*|months?|years?|last week)\b/.test(q)) {
    return { id: "help" };
  }
  if (/\b(sales?|revenue|income|turnover|sold|money|orders? (?:were )?placed|new orders?)\b/.test(q)) {
    const period = /\byesterdays?\b/.test(q) ? "yesterday" : /\btodays?\b/.test(q) ? "day"
      : /\b(14 days|two weeks|2 weeks|fortnight)\b/.test(q) ? "fortnight" : "week";
    return { id: "sales", period };
  }
  if (/\b(packs?|packing|packages?|ship\w*|dispatch\w*|ready|orders?|fulfil\w*)\b/.test(q)) {
    return { id: "shipping" };
  }
  return { id: "help" };
}
