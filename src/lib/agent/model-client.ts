import { looksLikeCredential } from "./sensitive";
import type { ConsoleModel } from "./model-config";
import type { ToolDefinition } from "./tools";
import type { AgentMessage } from "@/lib/lace/types";

type TextMessage = { role: "assistant" | "user"; content: string };
type Call = { id: string; name: string; input: unknown };
export type ToolResult = { id: string; content: string; error?: boolean };
interface Reply { text: string; calls: Call[] }

const MAX_CALLS = 4;
const MAX_TEXT = 16_000;

export class ModelRequestError extends Error {
  constructor(readonly status = 502) {
    super("Unable to complete a console model request.");
  }
}

// Replay only bounded conversational text. Old tool results and provider
// reasoning have no place in the next request or in a different provider.
export function recentText(messages: AgentMessage[]): TextMessage[] {
  const text: TextMessage[] = [];
  let remaining = 24_000;
  for (let i = messages.length - 1; i >= 0 && text.length < 12; i--) {
    const { role, content } = messages[i];
    if ((role !== "assistant" && role !== "user") || !content?.trim()) continue;
    if (content.length > remaining) break;
    remaining -= content.length;
    text.unshift({ role, content });
  }
  // Messages API expects a user at the start of history.
  while (text[0]?.role === "assistant") text.shift();
  return text;
}

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function nonempty(value: unknown, limit: number): string {
  if (typeof value !== "string" || !value.trim() || value.length > limit) throw new ModelRequestError();
  return value;
}

function checkedReply(text: string[], calls: Call[]): Reply {
  const content = text.join("\n").trim();
  if ((!content && !calls.length) || content.length > MAX_TEXT || calls.length > MAX_CALLS ||
      new Set(calls.map(c => c.id)).size !== calls.length) throw new ModelRequestError();
  return { text: content, calls };
}

// Keep tool IDs and reasoning local to this request. OpenAI's opaque encrypted
// reasoning is passed through on tool follow-ups with store:false. It is never
// logged, persisted in the transcript, or returned to the browser.
function openAIReply(data: unknown, history: unknown[]): Reply {
  if (!object(data) || data.status !== "completed" || !Array.isArray(data.output)) throw new ModelRequestError();
  const calls: Call[] = [];
  const text: string[] = [];
  for (const item of data.output) {
    if (!object(item)) throw new ModelRequestError();
    if (item.type === "reasoning") {
      if (typeof item.encrypted_content !== "string") throw new ModelRequestError();
    } else if (item.type === "function_call") {
      if (item.status && item.status !== "completed") throw new ModelRequestError();
      const id = nonempty(item.call_id, 256);
      const name = nonempty(item.name, 100);
      let input: unknown;
      try {
        input = JSON.parse(nonempty(item.arguments, MAX_TEXT));
      } catch {
        throw new ModelRequestError();
      }
      calls.push({ id, name, input });
    } else if (item.type === "message" && item.role === "assistant" && Array.isArray(item.content)) {
      for (const block of item.content) {
        if (!object(block)) throw new ModelRequestError();
        if (block.type === "output_text") text.push(nonempty(block.text, MAX_TEXT));
        else if (block.type === "refusal") text.push(nonempty(block.refusal, MAX_TEXT));
        else throw new ModelRequestError();
      }
    } else throw new ModelRequestError();
  }
  const reply = checkedReply(text, calls);
  if (calls.length) history.push(...data.output);
  return reply;
}

function anthropicReply(data: unknown, history: unknown[]): Reply {
  if (!object(data) || !Array.isArray(data.content) || data.stop_reason === "max_tokens") throw new ModelRequestError();
  const calls: Call[] = [];
  const text: string[] = [];
  for (const block of data.content) {
    if (!object(block)) throw new ModelRequestError();
    if (block.type === "text") text.push(nonempty(block.text, MAX_TEXT));
    else if (block.type === "tool_use") {
      calls.push({ id: nonempty(block.id, 256), name: nonempty(block.name, 100), input: block.input });
    } else throw new ModelRequestError();
  }
  const reply = checkedReply(text, calls);
  if (calls.length) history.push({ role: "assistant", content: data.content });
  return reply;
}

export function createModelTurn(opts: {
  config: ConsoleModel;
  instructions: string;
  tools: ToolDefinition[];
  messages: TextMessage[];
  signal: AbortSignal;
  maxTokens?: number;
}) {
  const { config, instructions, tools } = opts;
  const openai = config.provider === "openai";
  const key = openai ? process.env.OPENAI_API_KEY?.trim() : process.env.ANTHROPIC_API_KEY?.trim();
  if (!config.ready || !key) throw new ModelRequestError(503);

  const url = openai ? "https://api.openai.com/v1/responses" : "https://api.anthropic.com/v1/messages";
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (openai) headers.Authorization = "Bearer " + key;
  else {
    headers["x-api-key"] = key;
    headers["anthropic-version"] = "2023-06-01";
  }
  const history: unknown[] = [...opts.messages];
  const signal = AbortSignal.any([opts.signal, AbortSignal.timeout(30_000)]);
  const definitions = !tools.length ? undefined : tools.map(({ name, description, input_schema }) => {
    const schema = { ...input_schema, additionalProperties: false };
    // Optional fields (especially refund amount) must not be auto-filled or
    // rewritten as nullable required fields by Responses strict mode.
    return openai
      ? { type: "function", name, description, parameters: schema, strict: false }
      : { name, description, input_schema: schema };
  });

  return async (results: ToolResult[], requiredTool?: string | false): Promise<Reply> => {
    if (requiredTool && !tools.some(t => t.name === requiredTool && t.readonly)) throw new ModelRequestError();
    if (results.length) {
      if (openai) {
        history.push(...results.map(r => ({
          type: "function_call_output", call_id: r.id,
          output: r.error ? JSON.stringify({ error: r.content }) : r.content,
        })));
      } else {
        history.push({
          role: "user",
          content: results.map(r => ({
            type: "tool_result", tool_use_id: r.id, content: r.content, is_error: r.error,
          })),
        });
      }
    }
    const body = openai ? {
      model: config.model, instructions, input: history, tools: definitions, store: false,
      include: ["reasoning.encrypted_content"], max_output_tokens: opts.maxTokens ?? 2048, parallel_tool_calls: definitions ? false : undefined,
      tool_choice: requiredTool ? { type: "function", name: requiredTool } : undefined,
    } : {
      model: config.model, system: instructions, messages: history, tools: definitions, max_tokens: opts.maxTokens ?? 1024,
      tool_choice: requiredTool ? { type: "tool", name: requiredTool, disable_parallel_tool_use: true } : undefined,
    };
    // No fallback to another provider on errors. Never log the upstream
    // response body or include raw errors in the client response.
    try {
      const json = JSON.stringify(body);
      if (looksLikeCredential(json)) throw new ModelRequestError();
      const res = await fetch(url, {
        method: "POST", headers, body: json, signal, redirect: "error", cache: "no-store",
      });
      if (!res.ok) throw new ModelRequestError(res.status === 429 ? 429 : 502);
      const data: unknown = await res.json();
      const reply = openai ? openAIReply(data, history) : anthropicReply(data, history);
      if (!definitions && reply.calls.length) throw new ModelRequestError();
      return reply;
    } catch (error) {
      if (error instanceof ModelRequestError) throw error;
      throw new ModelRequestError(signal.aborted ? 504 : 502);
    }
  };
}
