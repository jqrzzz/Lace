import { looksLikeCredential } from "@/lib/agent/sensitive";
import type { NextRequest } from "next/server";
import { buildConciergeSystemPrompt } from "@/lib/agent/knowledge";
import { getDemoReply } from "@/lib/agent/demo-replies";
import { createModelTurn } from "@/lib/agent/model-client";
import { getConciergeModel } from "@/lib/agent/model-config";
import { fail, ok } from "@/lib/api";
import type { ConciergeMessage } from "@/lib/lace/types";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";

const MAX_TEXT = 2000;
const MAX_HISTORY = 8;

function validText(value: unknown): value is string {
  return typeof value === "string" && value.length <= MAX_TEXT && !!value.trim() && !value.includes("\0") && !looksLikeCredential(value);
}

// The storefront owns the transcript. Rebuild recent messages from plain text
// so the visitor cannot supply provider-specific instructions or tool blocks.
function recentHistory(history: unknown = []): ConciergeMessage[] | null {
  if (!Array.isArray(history)) return null;
  const messages: ConciergeMessage[] = [];
  for (const entry of history.slice(-MAX_HISTORY)) {
    if ((entry?.role !== "user" && entry?.role !== "assistant") || !validText(entry.content)) {
      return null;
    }
    if (entry.role === "assistant" && !messages.length) continue;
    messages.push({ role: entry.role, content: entry.content.trim() });
  }
  return messages;
}

export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  const minute = checkRateLimit(`concierge:m:${ip}`, 8, 60_000);
  const hour = checkRateLimit(`concierge:h:${ip}`, 30, 60 * 60_000);
  if (!minute.allowed || !hour.allowed) {
    const resetAt = !minute.allowed ? minute.resetAt : hour.resetAt;
    return fail("Please wait a little before sending another message.", {
      status: 429,
      retryAfter: Math.ceil((resetAt - Date.now()) / 1000),
    });
  }

  const body = await req.json().catch(() => null);
  if (!validText(body?.userText)) {
    return fail("Enter a question of up to 2,000 characters.", { status: 400 });
  }
  const userText = body.userText.trim();
  const messages = recentHistory(body.history);
  if (!messages) return fail("Invalid chat history.", { status: 400 });
  messages.push({ role: "user", content: userText });

  // The public channel uses its own opt-in and never inherits console tools.
  const config = getConciergeModel();
  if (config.ready) {
    try {
      const run = createModelTurn({
        config,
        instructions: buildConciergeSystemPrompt(),
        messages,
        tools: [],
        signal: req.signal,
        maxTokens: 400,
      });
      const { text } = await run([], false);
      return ok({ reply: text }, { mode: "live" });
    } catch {
      // Use the same local FAQ for outages and unusable provider replies.
    }
  }
  return ok({ reply: getDemoReply("concierge", userText) }, { mode: "demo" });
}
