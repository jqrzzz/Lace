import { z } from "zod";
import { REPORTS } from "./catalog";
import type { StudioScope } from "./access-types";
import { topics } from "./follow-ups-shared";
import { reportSchemas, scenarioInputs } from "./report-schemas";

// Never build the destination for authenticated Actions from Host or a
// forwarded request header. In a preview the schema is deliberately inert.
export function studioOrigin() {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "");
    if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" ||
        url.search || url.hash || url.port || url.hostname === "localhost" || url.hostname.endsWith(".invalid")) return null;
    return url.origin;
  } catch {
    return null;
  }
}

const content = (schema: unknown) => ({ "application/json": { schema } });
const responses = (schema: unknown) => ({
  200: { description: "Success", content: content(schema) },
  400: { description: "Check the request fields" },
  401: { description: "Configure a valid studio key in authentication settings" },
  403: { description: "Missing permission. Do not retry with this key" },
  429: { description: "Wait a minute before retrying" },
  503: { description: "Records unavailable. Never infer zero from a missing value" },
});

export function actionSchema(scopes: StudioScope[], origin: string | null) {
  const paths: Record<string, unknown> = {};
  for (const report of REPORTS.filter(r => scopes.includes(r.scope))) {
    const schema = z.toJSONSchema(reportSchemas[report.name]);
    delete schema.$schema;
    const parameters = report.scope === "finance" ? Object.entries(scenarioInputs.shape).map(([name, input]) => {
      const schema = z.toJSONSchema(input.unwrap());
      delete schema.$schema;
      return { name, in: "query", required: false, schema };
    }) : undefined;
    paths["/api/studio/v1/" + report.scope] = {
      get: {
        operationId: report.name, summary: report.title, description: report.description, parameters,
        "x-openai-isConsequential": false, responses: responses(schema),
      },
    };
  }
  if (scopes.includes("drafts")) {
    paths["/api/studio/v1/drafts"] = {
      post: {
        operationId: "suggest_follow_up",
        summary: "Suggest a private follow-up for owner review",
        description: "Only on explicit request and confirmation. Create one review draft. Never send customer or contributor details, credentials or private stories. No other business action occurs.",
        "x-openai-isConsequential": true,
        requestBody: { required: true, content: content({
          type: "object", additionalProperties: false, required: ["requestId", "topic", "title", "details"],
          properties: {
            requestId: { type: "string", pattern: "^[a-zA-Z0-9_-]{8,80}$", description: "New unique ID per proposal. Keep it unchanged when retrying the same content." },
            topic: { type: "string", enum: Object.keys(topics) },
            title: { type: "string", minLength: 3, maxLength: 100 },
            details: { type: "string", minLength: 1, maxLength: 1000 },
            dueOn: { type: "string", format: "date", description: "Optional, only if the owner supplied a due date." },
          },
        }) },
        responses: {
          ...responses({
            type: "object", required: ["id", "duplicate", "effect"],
            properties: { id: { type: "string" }, duplicate: { type: "boolean" }, effect: { type: "string", enum: ["draft_only"] } },
          }),
          409: { description: "This ID is already in use for different content. Stop and check with the owner." },
        },
      },
    };
  }
  return {
    openapi: "3.1.0",
    info: { title: "Lace by La Luz Studio", version: "1.0.0", description: "Private reports and optional follow-up suggestions for the Lace studio owner." },
    servers: [{ url: origin ?? "https://studio.example.invalid" }],
    security: [{ studioKey: [] }],
    components: { schemas: {}, securitySchemes: { studioKey: { type: "http", scheme: "bearer" } } },
    paths,
  };
}
