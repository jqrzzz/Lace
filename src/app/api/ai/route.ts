import { looksLikeCredential } from "@/lib/agent/sensitive";
import { NextRequest, NextResponse } from "next/server";
import { getAdminActor } from "@/lib/admin-auth";
import { BRAND_VOICE, BUSINESS_FACTS } from "@/lib/agent/knowledge";
import { createModelTurn, ModelRequestError } from "@/lib/agent/model-client";
import { getConsoleModel } from "@/lib/agent/model-config";

// This legacy copywriting endpoint has no store access or publishing tools.
const instructions = `
Draft product descriptions, customer emails and social posts for ${BUSINESS_FACTS.name}.
Return copy for human review. Never claim to have sent, published or changed anything.
Use only the facts below for business claims. Never invent prices, discounts, stock,
delivery promises, customer stories or church endorsements. Traveler designs are
independent previews. If essential details are missing, ask the writer to verify them.

Brand voice
${BRAND_VOICE}

Business facts
${Object.values(BUSINESS_FACTS).join("\n")}
`.trim();

export async function POST(req: NextRequest) {
  try {
    const actor = await getAdminActor(req);
    if (!actor) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
    if (actor.id === "demo" || (actor.role !== "owner" && actor.role !== "staff")) {
      return NextResponse.json({ error: "Staff access required." }, { status: 403 });
    }

    const body = await req.json().catch(() => null);
    const prompt = body?.prompt;
    if (typeof prompt !== "string" || prompt.length > 4000 || !prompt.trim() || prompt.includes("\0")) {
      return NextResponse.json(
        { error: "Enter a prompt of up to 4,000 characters." },
        { status: 400 },
      );
    }

    if (looksLikeCredential(prompt)) return NextResponse.json({ error: "Remove the key from the draft." }, { status: 400 });
    const config = getConsoleModel();
    if (!config.ready) {
      return NextResponse.json({ error: "Vela is not connected." }, { status: 503 });
    }
    const run = createModelTurn({
      config,
      instructions,
      messages: [{ role: "user", content: prompt.trim() }],
      tools: [],
      signal: req.signal,
      maxTokens: 1024,
    });
    const { text } = await run([], false);
    return NextResponse.json({ response: text });
  } catch (error) {
    return NextResponse.json(
      { error: "AI assistant is temporarily unavailable." },
      { status: error instanceof ModelRequestError ? error.status : 500 },
    );
  }
}
