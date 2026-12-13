# Vela and private connections

Use [Ask Vela](http://localhost:3000/admin/chat) to check the studio and [AI & connections](http://localhost:3000/admin/connections) to decide what another tool can read. These links assume a local preview. On a hosted store use the same paths under your own domain.

| What you want | Where to start | What it needs |
| --- | --- | --- |
| Compare prices and check gift or batch stages | [Ask Vela → Owner review](http://localhost:3000/admin/chat?quick=review) | Owner access only. No model key |
| Ask what needs packing or what to restock | Ask Vela → Quick answers | Existing studio reports. No model key |
| Share a snapshot with ChatGPT | AI & connections → Prepare a brief | An owner can review and copy the selected figures |
| Draft with store context in Vela | Playbooks → Review in chat | Signed-in staff or owner, a connected store and a model API account |
| Ask a private GPT for current figures | AI & connections → ChatGPT Action | A custom GPT with Actions, HTTPS and a studio key |
| Read from another service | AI & connections → MCP & API | A client with Bearer support and a separate studio key |

## Try a morning review

1. In **Ask Vela**, try “How were sales yesterday?” and “What should I restock?” Quick answers use keywords to select reports already loaded in the page. Refresh for current figures. The overview’s suggested first step follows the queues in priority order.
2. In **Restock planner**, change supplier lead time and safety stock. Check pending deliveries before buying. Scenario changes stay on that page.
3. In **AI & connections**, select the reports you want and choose **Prepare brief**. Read it before copying or downloading. The export contains private business figures. Sharing it gives the recipient a copy. Clearing the preview leaves downloaded or already shared copies intact.
4. In **Follow-ups**, accept a suggestion, check it under **To do**, then mark the task complete. This changes only your task list. Dismiss anything irrelevant. A church invitation in Traveler review starts with an empty template and requires separate permission for design or publicity.

The disconnected preview uses fictional figures. Quick answers and the planner reflect sample purchase receipts in this browser. Exports use the initial fixtures. Sample keys grant no access, schemas use an inactive example host and chat prompts can be copied or edited. No live store is connected in this mode.

### Review prices and studio work privately

In **Ask Vela → Quick answers**, owners can ask “Which SKU has the highest contribution?” or open **Compare SKU margins, giving and production**. Choose a SKU and try a different retail price in dollars. Current retail comes from the active product. The estimate subtracts materials, labor, packaging, postage, one matched gift including delivery, and payment fees from the amount collected. The fee applies to retail plus shipping. Margin is contribution divided by that amount. Estimates exclude overhead, tax, discounts and returns. Use the books for realized profit. A trial stays in the tab and never changes a product.

Try $74.99 and $75.00 on the same SKU. US standard customer shipping drops from $5.99 to zero at $75.00. The studio still pays outbound postage, so the higher price can yield a smaller contribution. In the live store, save each SKU’s costs and target in **Margins**. Missing cards and conflicting variant prices are excluded from the estimates and counted. Sample comparisons use the starting sourcing examples, including an illustrative $125 allowance for 50 engraved pendants with tooling still unquoted. Sample stage counts omit browser edits.

The same review distinguishes veils pending a match, allocated, in transit and delivered. Check the private ledger for evidence and consent separately. Production counts measure batches. Open a purchasing, production, marketing or giving starter to edit a private reminder. **Save task** adds it to the owner’s list. **Request a veil sample** and **Bilingual veil launch** in Playbooks open editable prompts. The supplier draft asks about the shoulder-length cut, pendant weight, finish and attachment. The launch draft keeps the rosette pendant in preview until sampling. Both prompts keep lettering off the lace. City names belong on the keepsake card. Their first AI turn has no tools. Nothing contacts suppliers, approves batches or publishes copy.

## Connect the live store

Review the [staging checklist](OPERATIONS.md) first. Apply missing [database migrations](supabase/migrations) in order through at least 0022 for these reports. A project at 0019 needs 0020 for mission impact, 0021 for production and 0022 for studio insights. Apply subsequent migrations for the rest of the studio. Check Supabase Auth, owner roles, grants and the exposed `lace` schema. Use PostgreSQL 15 or later. Set `NEXT_PUBLIC_SITE_URL` to the final HTTPS origin before building. Use the bare host without a path or credentials. Verify that it belongs to the store. Keep the service role key on the server.

### Optional model for Vela

The public site has no floating assistant. Its veil guide runs in the browser without a model. Vela remains available to staff in the studio. The standalone `/api/concierge/turn` endpoint is still accessible to existing clients and has its own provider setting. [Public search discovery](SEO.md) works independently of these connections.

In your host’s server environment set one provider and its key. Use a model your account can access that supports the required tools. Rebuild or restart after changes.

| Setting | Effect |
| --- | --- |
| `LACE_AI_PROVIDER=openai` and `OPENAI_API_KEY` | OpenAI Responses API. Override `OPENAI_MODEL` to change the default `gpt-4.1-mini` |
| `LACE_AI_PROVIDER=anthropic` and `ANTHROPIC_API_KEY` | Anthropic Messages API. Set `ANTHROPIC_MODEL` to a supported model if the existing `claude-sonnet-4-20250514` is unavailable |
| `LACE_AI_PROVIDER=local` | Quick answers only in the console |
| `LACE_CONCIERGE_PROVIDER=local` | The concierge endpoint uses local FAQ matching only. Set this explicitly to keep public model use off |
| `LACE_CONCIERGE_PROVIDER=openai` or `anthropic` | The public endpoint uses the selected provider and its model setting, with no business tools. The FAQ handles outages |

If console selection is blank, an existing Anthropic key takes priority over an OpenAI key. A blank concierge setting preserves Anthropic API access when that key is present. Adding only an OpenAI key leaves the endpoint local. Visitor limits are per IP per running app instance. Set provider spending limits before enabling public AI. A ChatGPT subscription and API usage have separate billing. A private GPT Action can work without configuring either model in Lace.

**Test Vela** with **Weekly buying review** in Playbooks. The first request must read both sales and replenishment reports. Confirm the dates and quantities against the studio. Try **Traveler partnership invitation** to test a text-only workflow. The first turn is limited to the playbook’s allowed tools. Later ordinary chat turns can use the regular staff tools. Playbooks are manually started. Saving owner preferences enables no scheduled mail or unattended approvals.

**Data leaving the studio** depends on the channel. Free-form staff chat may send the prompt, up to twelve prior conversation messages and selected store records to the configured provider. This can include order and tracking identifiers, customer names, purchase totals, general support correspondence and community records. Traveler inbox submissions are excluded from model tools. Avoid pasting private stories, addresses, passwords or keys. Staff conversations are shared in the studio. OpenAI requests set `store: false`. The studio retains chat and approval records, and provider processing policies still apply. Review the privacy notice and provider terms before activation.

**Changes in Vela** require a person. The assistant can propose supported actions in Approvals and stops at the first proposal. Check the exact record and amount before approving. Money actions require an owner. Check the final execution result or payment record before retrying. Approving an inbox draft saves text for review. Sending the reply is a separate step.

## Connect a private GPT in ChatGPT

1. Open **AI & connections → ChatGPT Action**. Start with **Daily operations** only. The other report permissions are independent. **Suggest follow-ups** is optional.
2. Choose **Set up a matching key**. Review the checked permissions, pick an expiration and give the key a recognizable name. Create it and copy the secret once. Keep it out of prompts, code, URLs and screenshots.
3. In the [GPT editor](https://chatgpt.com/gpts/editor), create a private GPT and add an Action. Use API Key authentication with the Bearer type. Paste only the studio key in the authentication field. Never use a Supabase, Stripe or model key here.
4. Import the **OpenAPI 3.1 schema** using the studio’s copied URL or paste the downloaded JSON. Check the server domain and operation names. Copy **Suggested GPT instructions** into the GPT’s instructions. Save with access restricted to you. Anyone who can use the GPT could exercise the shared key’s permissions.
5. Ask “How many orders await shipment? How many of the oldest were checked?” Compare the answer with Shipping. With sales and restock permissions, try “Compare both sales periods and give me three buying priorities. Explain what is already on order.”
6. If you chose drafts, ask “Show me a proposed stock reminder to verify delivery dates. Wait for confirmation.” Once confirmed, check **Follow-ups → Needs review** in Lace. You can accept the suggestion into your list or dismiss it. A suggestion never issues a refund, modifies orders, places a purchase, alters inventory or sends a message.

For a private finance review, select **SKU contribution** explicitly on both the key and schema. Ask “Compare our top projected contributions at current prices with a $75 trial. Show shipping, excluded SKUs and assumptions.” With **Giving and production**, try “Count gift veils still owed and show production stages separately.” Existing keys gain neither read. Finance and workflow are excluded from regular staff model tools and the default schema. The Vela owner review runs locally and keeps these figures out of shared staff transcripts.

Keep the GPT private. Confirm your plan and workspace allow Actions and can reach the HTTPS domain. A login wall or personal development preview can prevent server-to-server calls. To rotate, create a replacement, update the authentication field, verify it and revoke the old key. Revoke a lost key immediately. Key metadata shows last use and expiration. A revoked key cannot read fresh data. Revocation does not erase previous exports or replies.

## Interface for other tools

Each key belongs to one owner, has 1–90 days of validity and allows 60 requests per minute, including discovery. The database stores a SHA-256 digest of the high-entropy secret. Demoting the owner or changing the linked Auth account revokes their keys. Supply `Authorization: Bearer <studio-key>` from your server-side secret manager. Do not put it in the URL. Only finance accepts optional read parameters.

| Permission | REST path under `/api/studio/v1` | MCP tool | Contents |
| --- | --- | --- | --- |
| operations | GET `/operations` | `operations_brief` | Aggregate shipping, stock, inbox, approval and giving counts. The packing check samples up to five oldest orders |
| sales | GET `/sales` | `sales_snapshot` | Two seven-day periods in USD cents. Orders placed cover all statuses. Sales sum paid, processing, shipped and delivered orders with shipping and tax. Today may be incomplete |
| restock | GET `/restock` | `restock_plan` | Suggested totals and up to ten priorities by SKU. Check `truncated` and `unmatchedHolds` |
| finance | GET `/finance` | `margin_scenarios` | Private contribution projections in USD cents. Optional `sku` and `trialCents` |
| workflow | GET `/workflow` | `workflow_snapshot` | Gift veils by ledger stage and batch counts by production stage |
| drafts | POST `/drafts` | Unavailable | One private review suggestion |

Use `GET /api/studio/v1/finance?sku=LL-01&trialCents=7500` or MCP arguments `{"sku":"LL-01","trialCents":7500}`, substituting a real active SKU. Omit `sku` to compare all active variants. The SKU match ignores case. `trialCents` must be an integer from 1 to 99,999,999. Omit it for current pricing alone. Avoid logging query strings. Check `matchedSkus`, `missingCosts`, `priceIssues` and `projectedSkus` for coverage. The report returns the ten highest per-order contributions ranked at trial retail when supplied, otherwise current retail. `belowGoal` counts all projections on that basis. Divide `marginBps` by 100 for percent. A positive `changeCents` indicates higher contribution on one sale, without predicting future sales volume.

**Keep finance access narrow.** The response omits raw cost cards. Prices and contribution together reveal sensitive cost information. Share only with trusted recipients and avoid supplier prompts or shared staff chat.

Reports omit names, addresses, order numbers, message text, supplier costs and contributor stories. Keep SKUs free of personal information. Honor `asOf`, null sections and incomplete periods. Never infer zero from an unavailable report. Keep profit and settlement calculations in the books and payment system.

**MCP** uses stateless Streamable HTTP at `/api/studio/mcp` with a manually configured Bearer header. Use POST, `Content-Type: application/json` and `Accept: application/json, text/event-stream`. Initialize the client, list tools and call a permitted report with an empty object. Only granted read tools appear. Send one request at a time, without a browser Origin or with the configured site Origin. There is no standalone event stream, OAuth discovery or automatic ChatGPT installation. Use the GPT Action path above for ChatGPT.

**OpenAPI** at `/api/studio/openapi.json` defaults to operations, restock and sales. Select explicit paths with `?scopes=operations,restock,sales,finance,workflow,drafts`. Schema selection changes discovery only. The server checks actual key permissions on each call. The optional draft operation requests confirmation in ChatGPT. Other clients should also ask before submitting. All suggestions wait for review in Lace.

Example draft body

```json
{
  "requestId": "restock-review-001",
  "topic": "stock",
  "title": "Check the next restock",
  "details": "Verify inbound dates against shelf counts before buying."
}
```

Use a new unique request ID for each proposal. On a network retry send the identical ID and content with the same key. A duplicate returns the existing ID and `duplicate: true`. A conflicting retry returns 409. Valid topics are `stock`, `partner`, `traveler`, `customer`, `purchasing`, `production`, `marketing`, `giving` and `other`. Optional `dueOn` uses YYYY-MM-DD. Keep drafts anonymous and leave out personal stories, contact information and credentials.

Check 401 for missing, expired or revoked keys, 403 for missing permission or a rejected MCP origin, 429 for rate limits and 503 for unavailable data. Respect `Retry-After`. Requests with JSON bodies are capped at 16 KiB on the connector. Avoid logging authorization headers and report content.

### Add another report

Start with the shared [catalog](src/lib/studio/catalog.ts), [schema](src/lib/studio/report-schemas.ts) and [reader](src/lib/studio/reports.ts). Explicitly select allowed fields, validate them and add an export formatter. Use a new scope for new access. Update the scope list, database constraint with a new migration, key labels, guidance and tests. Never silently widen existing keys. REST, the OpenAPI document and MCP use the shared catalog. Register any staff-facing Vela tool separately. Keep existing v1 meanings stable and use a new version for breaking changes.

Run the [local checks](OPERATIONS.md#local-regression-checks) and test with a disposable key. Verify the permitted report, a missing permission, a duplicate draft, an unavailable data source and a revoked key before enabling a new client.
