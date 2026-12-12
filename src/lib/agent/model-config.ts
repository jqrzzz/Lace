// Server-side console selection. Only the non-secret descriptor may be passed
// to client components. Visitor chat has its own, separate configuration.
export interface ConsoleModel {
  provider: "openai" | "anthropic";
  model: string;
  ready: boolean;
}

export function getConsoleModel(): ConsoleModel {
  const requested = process.env.LACE_AI_PROVIDER?.trim().toLowerCase();
  // Preserve the existing console if a store adds a second provider key.
  const provider = requested || (process.env.ANTHROPIC_API_KEY?.trim() ? "anthropic" : "openai");
  return descriptor(provider);
}

// Keep existing visitor chat on Anthropic by default. Configuring a private
// OpenAI console alone must never enable a new public, billable endpoint.
export function getConciergeModel(): ConsoleModel {
  return descriptor(process.env.LACE_CONCIERGE_PROVIDER?.trim().toLowerCase() || "anthropic");
}

function descriptor(provider: string): ConsoleModel {
  if (provider !== "openai" && provider !== "anthropic") {
    return { provider: "openai", model: "", ready: false };
  }
  const openai = provider === "openai";
  const model = openai
    ? process.env.OPENAI_MODEL?.trim() || "gpt-4.1-mini"
    : process.env.ANTHROPIC_MODEL?.trim() || "claude-sonnet-4-20250514";
  const key = openai ? process.env.OPENAI_API_KEY?.trim() : process.env.ANTHROPIC_API_KEY?.trim();
  // Never forward a pasted key or arbitrary text as a displayable model ID.
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/.test(model) || /^sk-/i.test(model)
    || model === process.env.ANTHROPIC_API_KEY?.trim() || model === process.env.OPENAI_API_KEY?.trim()) {
    return { provider, model: "", ready: false };
  }
  return { provider, model, ready: !!key };
}
