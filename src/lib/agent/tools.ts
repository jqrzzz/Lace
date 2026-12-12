// Tool catalog shared by the console, validation and approval workflow.
// The Vela route exposes only implemented readers and supported proposals.
// External apps have their own smaller catalog in lib/studio/catalog.ts.

export type ToolRisk = "low" | "normal" | "money" | "destructive";

export type ToolCategory =
  | "catalog"
  | "orders"
  | "customers"
  | "marketing"
  | "mission"
  | "editorial"
  | "ops";

/**
 * Minimal subset of JSON Schema we actually use — keeps the tool
 * definitions readable. Matches what Claude's tool-use API accepts.
 */
export interface JsonSchema {
  type: "object";
  properties: Record<
    string,
    {
      type: "string" | "number" | "integer" | "boolean" | "array";
      description?: string;
      enum?: readonly string[];
      items?: { type: "string" | "number" };
      minimum?: number;
      maximum?: number;
    }
  >;
  required?: readonly string[];
  additionalProperties?: boolean;
}

export interface ToolDefinition<TInput = Record<string, unknown>> {
  name: string;
  description: string;
  input_schema: JsonSchema;
  risk: ToolRisk;
  readonly: boolean;
  category: ToolCategory;
  /** One-line summary shown on the approval card / audit log. */
  summarize: (input: TInput) => string;
}

// ── Read tools ─────────────────────────────────────────────────
// Anything that only queries data. Safe for the agent to call
// without approval — mom still sees the call in the chat log.

const listOrders: ToolDefinition<{
  status?: string;
  limit?: number;
  search?: string;
}> = {
  name: "list_orders",
  description:
    "List recent orders for sales or customer history. Use operations_brief for the shipping queue. Optional status filter.",
  input_schema: {
    type: "object",
    properties: {
      status: {
        type: "string",
        enum: [
          "pending",
          "paid",
          "processing",
          "shipped",
          "delivered",
          "cancelled",
          "refunded",
          "failed",
        ],
      },
      limit: { type: "integer", minimum: 1, maximum: 50 },
      search: {
        type: "string",
        description: "Match against order number, customer name, or email.",
      },
    },
  },
  risk: "low",
  readonly: true,
  category: "orders",
  summarize: (i) =>
    `Look up orders${i.status ? ` with status ${i.status}` : ""}${
      i.search ? ` matching "${i.search}"` : ""
    }.`,
};

const getOrder: ToolDefinition<{ order_number: string }> = {
  name: "get_order",
  description:
    "Look up one order’s summary, status, totals and tracking by order number. Excludes addresses, private notes and contact details.",
  input_schema: {
    type: "object",
    properties: { order_number: { type: "string" } },
    required: ["order_number"],
  },
  risk: "low",
  readonly: true,
  category: "orders",
  summarize: (i) => `Look up order ${i.order_number}.`,
};

const listCustomers: ToolDefinition<{ search?: string; limit?: number }> = {
  name: "list_customers",
  description:
    "Search the customer list by name or email, or list the most recent.",
  input_schema: {
    type: "object",
    properties: {
      search: { type: "string" },
      limit: { type: "integer", minimum: 1, maximum: 50 },
    },
  },
  risk: "low",
  readonly: true,
  category: "customers",
  summarize: (i) =>
    i.search ? `Search customers for "${i.search}".` : "List recent customers.",
};

const listInbox: ToolDefinition<{ status?: string; message_id?: string }> = {
  name: "list_inbox",
  description: "Read up to eight recent general inbox messages. Defaults to new messages. If given a message ID, read only that message using message_id. Traveler messages are private and unavailable.",
  input_schema: {
    type: "object",
    properties: {
      message_id: { type: "string", description: "Exact ID supplied by the operator. Omit status for a specific message." },
      status: {
        type: "string",
        enum: ["new", "drafted", "replied", "archived"],
      },
    },
  },
  risk: "low",
  readonly: true,
  category: "customers",
  summarize: (i) => i.message_id ? "Read the selected inbox message." : `Show ${i.status ?? "new"} inbox messages.`,
};

const listMissionRecipients: ToolDefinition<Record<string, never>> = {
  name: "list_mission_recipients",
  description:
    "List the church communities currently receiving gifted veils, with their running totals.",
  input_schema: { type: "object", properties: {} },
  risk: "low",
  readonly: true,
  category: "mission",
  summarize: () => "List gifted communities.",
};

const briefingToday: ToolDefinition<Record<string, never>> = {
  name: "briefing_today",
  description:
    "Summarize today's sales, revenue, pending approvals, new inbox messages and newsletter signups. Use operations_brief for current stock, shipping or gift queues.",
  input_schema: { type: "object", properties: {} },
  risk: "low",
  readonly: true,
  category: "ops",
  summarize: () => "Pull today's briefing.",
};

const operationsBrief: ToolDefinition<Record<string, never>> = {
  name: "operations_brief",
  description:
    "Check active SKU alerts, the paid and processing shipping queue, and the giving backlog. Returns current totals, up to five lowest-stock SKUs and five oldest orders with packing issues if any. A null section means that source is unavailable.",
  input_schema: { type: "object", properties: {}, additionalProperties: false },
  risk: "low",
  readonly: true,
  category: "ops",
  summarize: () => "Check inventory, shipping and giving.",
};

// ── Normal-risk tools (edits, require approval only if mom opts in) ──

const replyToInboxDraft: ToolDefinition<{
  message_id: string;
  reply: string;
}> = {
  name: "draft_inbox_reply",
  description:
    "Draft a reply to a contact message. This does NOT send — it writes to reply_draft and sets status to 'drafted'. Mom reviews and hits send.",
  input_schema: {
    type: "object",
    properties: {
      message_id: { type: "string" },
      reply: { type: "string", description: "The draft reply, in English." },
    },
    required: ["message_id", "reply"],
  },
  risk: "normal",
  readonly: false,
  category: "customers",
  summarize: (i) =>
    `Draft reply to inbox message ${i.message_id.slice(0, 8)}…`,
};

const draftJournalPost: ToolDefinition<{
  title: string;
  category: string;
  excerpt: string;
  body_markdown: string;
}> = {
  name: "draft_journal_post",
  description:
    "Create a journal post in 'draft' status. Never auto-publishes. Mom reviews and promotes to 'published'.",
  input_schema: {
    type: "object",
    properties: {
      title: { type: "string" },
      category: {
        type: "string",
        enum: ["Heritage", "Craft", "Sisterhood", "Mission", "Rituals"],
      },
      excerpt: { type: "string" },
      body_markdown: {
        type: "string",
        description: "Post body as markdown — the server converts it.",
      },
    },
    required: ["title", "category", "excerpt", "body_markdown"],
  },
  risk: "normal",
  readonly: false,
  category: "editorial",
  summarize: (i) => `Draft journal post: "${i.title}".`,
};

const tagCustomer: ToolDefinition<{ customer_id: string; tag: string }> = {
  name: "tag_customer",
  description:
    "Add a tag to a customer (e.g. 'vip', 'centennial-buyer', 'bulk-ordered'). Useful for later segmentation.",
  input_schema: {
    type: "object",
    properties: {
      customer_id: { type: "string" },
      tag: { type: "string" },
    },
    required: ["customer_id", "tag"],
  },
  risk: "normal",
  readonly: false,
  category: "customers",
  summarize: (i) => `Tag customer ${i.customer_id.slice(0, 8)}… as "${i.tag}".`,
};

const markOrderShipped: ToolDefinition<{
  order_number: string;
  tracking_number?: string;
  carrier?: string;
}> = {
  name: "mark_order_shipped",
  description:
    "Mark an order as shipped. Sets status='shipped' and shipped_at=now(). Optionally records a tracking number and carrier in one go.",
  input_schema: {
    type: "object",
    properties: {
      order_number: { type: "string" },
      tracking_number: { type: "string" },
      carrier: {
        type: "string",
        description: "Carrier slug e.g. 'usps', 'fedex', 'ups', 'dhl'.",
      },
    },
    required: ["order_number"],
  },
  risk: "normal",
  readonly: false,
  category: "orders",
  summarize: (i) =>
    i.tracking_number
      ? `Mark ${i.order_number} shipped via ${i.carrier ?? "carrier"} (${i.tracking_number}).`
      : `Mark ${i.order_number} shipped.`,
};

const addTrackingNumber: ToolDefinition<{
  order_number: string;
  tracking_number: string;
  carrier?: string;
}> = {
  name: "add_tracking_number",
  description:
    "Attach a tracking number (and optionally a carrier) to an order without changing its status. Use when the label was printed in the warehouse but the order isn't shipped yet.",
  input_schema: {
    type: "object",
    properties: {
      order_number: { type: "string" },
      tracking_number: { type: "string" },
      carrier: { type: "string" },
    },
    required: ["order_number", "tracking_number"],
  },
  risk: "normal",
  readonly: false,
  category: "orders",
  summarize: (i) =>
    `Add tracking ${i.tracking_number} to ${i.order_number}${i.carrier ? ` via ${i.carrier}` : ""}.`,
};

const assignMissionGift: ToolDefinition<{
  gift_id: string;
  recipient_id: string;
}> = {
  name: "assign_mission_gift",
  description:
    "Allocate a pending mission gift to a recipient community. Sets status='allocated' and allocated_at=now(). Use the recipient id from list_mission_recipients.",
  input_schema: {
    type: "object",
    properties: {
      gift_id: { type: "string" },
      recipient_id: { type: "string" },
    },
    required: ["gift_id", "recipient_id"],
  },
  risk: "normal",
  readonly: false,
  category: "mission",
  summarize: (i) =>
    `Allocate gift ${i.gift_id.slice(0, 8)}… to recipient ${i.recipient_id.slice(0, 8)}….`,
};

const markGiftDelivered: ToolDefinition<{ gift_id: string; story?: string }> = {
  name: "mark_gift_delivered",
  description:
    "Mark a mission gift as delivered. Triggers the 'Her name is…' update email to the original buyer.",
  input_schema: {
    type: "object",
    properties: {
      gift_id: { type: "string" },
      story: {
        type: "string",
        description:
          "Optional dispatch story — 2–3 sentences about the community / sister receiving the veil.",
      },
    },
    required: ["gift_id"],
  },
  risk: "normal",
  readonly: false,
  category: "mission",
  summarize: (i) => `Mark gift ${i.gift_id.slice(0, 8)}… delivered.`,
};

// ── Money-risk tools (always require mom's explicit approval) ──

const refundOrder: ToolDefinition<{
  order_number: string;
  amount_cents?: number;
  reason: string;
}> = {
  name: "refund_order",
  description:
    "Refund an order via Stripe. If amount_cents is omitted, full refund. Always requires mom's approval.",
  input_schema: {
    type: "object",
    properties: {
      order_number: { type: "string" },
      amount_cents: {
        type: "integer",
        minimum: 1,
        description: "Partial refund amount in cents. Omit for full refund.",
      },
      reason: {
        type: "string",
        description: "Short internal note — why this refund is being issued.",
      },
    },
    required: ["order_number", "reason"],
  },
  risk: "money",
  readonly: false,
  category: "orders",
  summarize: (i) =>
    i.amount_cents
      ? `Refund $${(i.amount_cents / 100).toFixed(2)} on order ${i.order_number}.`
      : `Full refund on order ${i.order_number}.`,
};

const updateProductPrice: ToolDefinition<{
  slug: string;
  price_cents: number;
}> = {
  name: "update_product_price",
  description:
    "Change a product's published price. Money-risk because it affects new-order totals.",
  input_schema: {
    type: "object",
    properties: {
      slug: { type: "string" },
      price_cents: { type: "integer", minimum: 0 },
    },
    required: ["slug", "price_cents"],
  },
  risk: "money",
  readonly: false,
  category: "catalog",
  summarize: (i) =>
    `Change ${i.slug} price to $${(i.price_cents / 100).toFixed(2)}.`,
};

const sendBroadcast: ToolDefinition<{
  template: string;
  subject: string;
  audience: string;
  scheduled_for?: string;
}> = {
  name: "send_broadcast",
  description:
    "Queue an email broadcast campaign. Always requires approval and records audience size at approval time.",
  input_schema: {
    type: "object",
    properties: {
      template: { type: "string" },
      subject: { type: "string" },
      audience: {
        type: "string",
        description:
          "Plain-English audience description (e.g. 'subscribers who joined in the last 6 months').",
      },
      scheduled_for: {
        type: "string",
        description: "ISO timestamp. Omit to send on approval.",
      },
    },
    required: ["template", "subject", "audience"],
  },
  risk: "money",
  readonly: false,
  category: "marketing",
  summarize: (i) => `Send "${i.subject}" to ${i.audience}.`,
};

// ── Destructive tools (always require approval; cannot be auto-run) ──

const deleteProduct: ToolDefinition<{ slug: string; reason: string }> = {
  name: "archive_product",
  description:
    "Soft-delete a product (sets active = false). We never hard-delete — historical orders still need to render their line items.",
  input_schema: {
    type: "object",
    properties: {
      slug: { type: "string" },
      reason: { type: "string" },
    },
    required: ["slug", "reason"],
  },
  risk: "destructive",
  readonly: false,
  category: "catalog",
  summarize: (i) => `Archive product ${i.slug} (${i.reason}).`,
};

const unsubscribeCustomer: ToolDefinition<{
  email: string;
  reason: string;
}> = {
  name: "unsubscribe_customer",
  description:
    "Unsubscribe an email from the newsletter. Destructive because it removes someone from marketing permanently.",
  input_schema: {
    type: "object",
    properties: {
      email: { type: "string" },
      reason: { type: "string" },
    },
    required: ["email", "reason"],
  },
  risk: "destructive",
  readonly: false,
  category: "marketing",
  summarize: (i) => `Unsubscribe ${i.email}.`,
};

// ── Registry ───────────────────────────────────────────────────

const restockPlan: ToolDefinition = {
  name: "restock_plan",
  description: "Check demand-based restock suggestions by SKU using sold units, current inventory, holds and inbound purchase orders. Advisory only. Check the date and report any truncation.",
  input_schema: { type: "object", properties: {}, additionalProperties: false },
  risk: "low", readonly: true, category: "ops",
  summarize: () => "Check the restock plan.",
};

const salesSnapshot: ToolDefinition = {
  name: "sales_snapshot",
  description: "Compare aggregate store sales and order counts in the last seven calendar days including today versus the previous seven. Includes shipping and tax. Does not measure profit or cash flow.",
  input_schema: { type: "object", properties: {}, additionalProperties: false },
  risk: "low", readonly: true, category: "ops",
  summarize: () => "Compare two weeks of store sales.",
};

export const TOOL_REGISTRY = {
  restock_plan: restockPlan,
  sales_snapshot: salesSnapshot,
  list_orders: listOrders,
  get_order: getOrder,
  list_customers: listCustomers,
  list_inbox: listInbox,
  list_mission_recipients: listMissionRecipients,
  briefing_today: briefingToday,
  operations_brief: operationsBrief,
  draft_inbox_reply: replyToInboxDraft,
  draft_journal_post: draftJournalPost,
  tag_customer: tagCustomer,
  mark_order_shipped: markOrderShipped,
  add_tracking_number: addTrackingNumber,
  assign_mission_gift: assignMissionGift,
  mark_gift_delivered: markGiftDelivered,
  refund_order: refundOrder,
  update_product_price: updateProductPrice,
  send_broadcast: sendBroadcast,
  archive_product: deleteProduct,
  unsubscribe_customer: unsubscribeCustomer,
} as const;

export type ToolName = keyof typeof TOOL_REGISTRY;

export const ALL_TOOLS: ToolDefinition[] = Object.values(
  TOOL_REGISTRY
) as unknown as ToolDefinition[];

/** Shape accepted by Claude's tool-use API. */
export function toolsForClaude() {
  return ALL_TOOLS.map((t) => ({
    name: t.name,
    description: t.description,
    input_schema: t.input_schema,
  }));
}

export function getTool(name: string): ToolDefinition | undefined {
  const registry = TOOL_REGISTRY as unknown as Record<string, ToolDefinition>;
  return Object.hasOwn(registry, name) ? registry[name] : undefined;
}
