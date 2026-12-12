import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE, GET, POST } from "./route";

// Exercise the actual report catalog, schemas, projection and MCP SDK. Only
// credential checks and source reads are replaced by deterministic fixtures.
const { authorize, connected, sales, operations, restock } = vi.hoisted(() => ({
  authorize: vi.fn(), connected: vi.fn(), sales: vi.fn(), operations: vi.fn(), restock: vi.fn(),
}));
vi.mock("@/lib/studio/access", () => ({ authorizeStudio: authorize }));
vi.mock("@/lib/db", () => ({ isLaceDbConfigured: connected }));
vi.mock("@/lib/lace/overview", () => ({ getSalesReport: sales, getWorkCounts: async () => null }));
vi.mock("@/lib/lace/operations-brief", () => ({ getOperationsBrief: operations }));
vi.mock("@/lib/lace/replenishment-data", () => ({ getRestockPlan: restock }));

function noReads() {
  for (const read of [operations, sales, restock]) expect(read).not.toHaveBeenCalled();
}

const url = new URL("https://store.example/api/studio/mcp");
const token = "Bearer test-credential";
const headers = { accept: "application/json, text/event-stream", "content-type": "application/json", authorization: token };
const list = { jsonrpc: "2.0", method: "tools/list", id: 1 };
const call = (name: string, args: unknown = {}) =>
  ({ ...list, method: "tools/call", params: { name, arguments: args } });
function post(body: unknown, extra: Record<string, string> = {}) {
  return POST(new Request(url, {
    method: "POST", headers: { ...headers, ...extra }, body: JSON.stringify(body),
  }));
}
function allow(...scopes: string[]) {
  authorize.mockResolvedValue({ ok: true, keyId: "key", ownerId: "owner", scopes });
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", url.origin);
  allow("operations");
  connected.mockReturnValue(true);
  sales.mockResolvedValue(Array.from({ length: 14 }, (_, i) => ({
    day: "2026-04-" + String(i + 1).padStart(2, "0"), new_orders: 1, revenue_cents: 1200,
  })));
});

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllEnvs();
});

describe("Studio MCP transport", () => {
  it("initializes, discovers and reads through the official client, without an HTTP listener", async () => {
    allow("operations", "sales", "drafts");
    const client = new Client({ name: "test-studio", version: "1.0" });
    const transport = new StreamableHTTPClientTransport(url, {
      requestInit: { headers: { Authorization: token } },
      fetch: async (input, init) => {
        const req = new Request(input, init);
        return req.method === "POST" ? POST(req) : GET();
      },
    });
    try {
      await client.connect(transport);
      expect(client.getServerVersion()?.name).toBe("lace-studio");
      expect(transport.sessionId).toBeUndefined();
      const { tools } = await client.listTools();
      expect(tools.map(t => t.name)).toEqual(["operations_brief", "sales_snapshot"]);
      for (const tool of tools) {
        expect(tool.inputSchema).toMatchObject({ type: "object", additionalProperties: false });
        expect(tool.outputSchema?.type).toBe("object");
        expect(tool.annotations).toMatchObject({ readOnlyHint: true, destructiveHint: false, openWorldHint: false });
      }
      const result = await client.callTool({ name: "sales_snapshot", arguments: {} });
      expect(result.structuredContent).toMatchObject({
        demo: false, currency: "USD", current: { ordersPlaced: 7, salesCents: 8400 }, salesChangeCents: 0,
      });
      expect(result.content).toEqual([{ type: "text", text: JSON.stringify(result.structuredContent) }]);
      expect(sales).toHaveBeenCalledTimes(1);
      expect(authorize).toHaveBeenCalledTimes(4); // initialize, initialized, list, call
      for (const [req] of authorize.mock.calls) expect(req.headers.get("authorization")).toBe(token);
    } finally {
      await client.close();
    }
  });

  it("checks permissions again on invocation and cannot queue drafts", async () => {
    allow("restock", "drafts");
    const listed = await post(list);
    expect(listed.headers.get("cache-control")).toContain("no-store");
    expect((await listed.json()).result.tools.map((t: {name: string}) => t.name)).toEqual(["restock_plan"]);
    allow("operations", "drafts");
    for (const name of ["restock_plan", "sales_snapshot", "drafts", "unknown"]) {
      const response = await post(call(name));
      expect((await response.json()).result.isError).toBe(true);
    }
    allow("drafts");
    expect((await post(list)).status).toBe(403);
    noReads();
  });

  it("withholds individual order details and refuses sample data even for an authenticated request", async () => {
    operations.mockResolvedValue({
      demo: false, asOf: "2026-01-01T00:00:00Z", giving: null, stock: null,
      shipping: { count: 10, oldest: [{ number: "LL-1001", issues: ["Missing recipient"] }] },
    });
    const result = (await (await post(call("operations_brief"))).json()).result;
    expect(result.structuredContent.shipping).toEqual({ awaitingShipment: 10, oldestChecked: 1, needReviewInSample: 1 });
    expect(JSON.stringify(result)).not.toMatch(/LL-1001|Missing recipient/);
    connected.mockReturnValue(false);
    expect((await (await post(call("operations_brief"))).json()).result.isError).toBe(true);
    expect(operations).toHaveBeenCalledTimes(1);
  });

  it("rejects unexpected arguments and batch calls before reading records", async () => {
    const response = await post(call("operations_brief", { includeOrders: true }));
    expect((await response.json()).result.isError).toBe(true);
    expect((await post([call("operations_brief")])).status).toBe(400);
    noReads();
  });

  it.each([401, 403, 429, 503])("preserves access failures (%i) and forbids caching", async status => {
    authorize.mockResolvedValue({ ok: false, status });
    const response = await post(list);
    expect(response.status).toBe(status);
    if (status === 401) expect(response.headers.get("www-authenticate")).toMatch(/^Bearer /);
    if (status === 429) expect(response.headers.get("retry-after")).toBe("60");
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(await response.text()).not.toContain(token);
    noReads();
  });

  it("rejects other browser origins before key use, including unconfigured deployments", async () => {
    expect((await post(list, { origin: "null" })).status).toBe(403);
    expect((await post(list, { origin: "https://outside.example" })).status).toBe(403);
    expect(authorize).not.toHaveBeenCalled();
    expect((await post(list, { origin: url.origin })).status).toBe(200);
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", undefined);
    expect((await post(list, { origin: url.origin })).status).toBe(403);
    expect((await post(list)).status).toBe(200);
  });

  it("does not expose storage exceptions", async () => {
    operations.mockRejectedValue(new Error("private storage detail"));
    const response = await post(call("operations_brief"));
    const body = await response.json();
    expect(body.result.isError).toBe(true);
    expect(JSON.stringify(body)).not.toContain("private");
    authorize.mockRejectedValue(new Error("private key detail"));
    const unavailable = await post(list);
    expect(unavailable.status).toBe(503);
    expect(await unavailable.text()).not.toContain("private key detail");
  });

  it("requires Streamable HTTP content negotiation and uses no GET or DELETE session", async () => {
    expect((await post(list, { accept: "application/json" })).status).toBe(406);
    expect((await post(list, { "mcp-protocol-version": "unsupported" })).status).toBe(400);
    for (const reply of [GET(), DELETE()]) {
      expect(reply.status).toBe(405);
      expect(reply.headers.get("allow")).toBe("POST");
    }
    noReads();
  });
});
