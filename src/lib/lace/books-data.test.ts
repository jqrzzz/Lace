import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PATCH, POST } from "@/app/api/admin/books/route";
import { BooksAccessError, getBooksMonth, SAMPLE_MONTH } from "./books-data";

let role: string | null;
const actor = () => role ? { id: "current-user", role } : null;
vi.mock("@/lib/admin-auth", () => ({
  getAdminActorFromCookies: async () => actor(),
  getAdminActor: async () => actor(),
}));

const payment = {
  id: "a36cf990-8043-4355-ac45-6320968ede9c",
  vendor: "  Mill ", category: "Materials", amount: "10.15", spent_on: "2024-02-29",
};
const order = {
  id: "one", order_number: "LL-1", currency: "usd", created_at: "2024-02-14T01:00:00Z",
  total_cents: 10000, shipping_cents: 500, tax_cents: 700, status: "refunded",
};
function request(method: string, body: unknown) {
  return new NextRequest("https://books.invalid/api/admin/books", { method, body: JSON.stringify(body) });
}
function rows(data: object[], range = "0-0/1") {
  return Response.json(data, { headers: { "Content-Range": range } });
}

// Exercise the project's Supabase client without a network connection.
const transport = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
beforeEach(() => {
  role = "owner";
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://books.invalid");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "test");
  vi.stubGlobal("fetch", transport);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  transport.mockReset();
});

describe("owner books", () => {
  it.each([null, "staff", "viewer"])("denies %s before reading or writing private records", async (label) => {
    role = label;
    await expect(getBooksMonth("2024-02")).rejects.toBeInstanceOf(BooksAccessError);
    expect((await POST(request("POST", payment))).status).toBe(label ? 403 : 401);
    expect((await PATCH(request("PATCH", payment))).status).toBe(label ? 403 : 401);
    expect(transport).not.toHaveBeenCalled();
  });

  it("reads the complete USD order cohort and only matching refunds, applying actual expenses", async () => {
    transport.mockImplementation(async (input) => {
      const { pathname, searchParams } = new URL(input);
      if (pathname.endsWith("/orders")) {
        return searchParams.get("offset") === "0" ? rows([order], "0-0/2") :
          rows([{ ...order, id: "two", currency: "EUR" }], "1-1/2");
      }
      if (pathname.endsWith("/book_expenses")) {
        return rows([{ ...payment, amount_cents: 1015, voided_at: null }]);
      }
      return rows([{
        id: "refund", entity_id: "one",
        metadata: { simulated: false, stripe_refund_id: "re_1", amount_cents: 10000 },
      }]);
    });
    const report = await getBooksMonth("2024-02");
    expect(report).toMatchObject({
      demo: false, excludedCurrencies: 1,
      summary: {
        grossCents: 10000, shippingCents: 500, taxCents: 700, refundsCents: 10000,
        retainedTaxCents: 0, expensesCents: 1015, contributionCents: -1015,
      },
    });
    const urls = transport.mock.calls.map(([input]) => new URL(input));
    const queries = (table: string) => urls.filter(u => u.pathname.endsWith("/" + table)).map(u => u.searchParams);
    const orders = queries("orders");
    expect(orders.map(q => q.get("offset"))).toEqual(["0", "1"]);
    expect(orders[0].getAll("created_at")).toEqual(["gte.2024-02-01T00:00:00Z", "lt.2024-03-01T00:00:00Z"]);
    expect(orders[0].get("status")).toBe("in.(paid,processing,shipped,delivered,refunded)");
    expect(orders[0].get("select")).not.toMatch(/email|address/);
    expect(queries("book_expenses")[0].getAll("spent_on")).toEqual(["gte.2024-02-01", "lt.2024-03-01"]);
    const audit = queries("audit_log")[0];
    expect(audit.has("created_at")).toBe(false);
    expect(audit.get("entity_id")).toBe("in.(one)");
    expect(audit.get("action")).toBe("eq.order.refund");
  });

  it("withholds contribution when refund records cannot be read", async () => {
    transport.mockImplementation(async (input) => {
      const path = new URL(input).pathname;
      if (path.endsWith("/orders")) return rows([{ ...order, status: "paid" }]);
      if (path.endsWith("/audit_log")) return Response.json({ message: "Error" }, { status: 403 });
      return rows([], "*/0");
    });
    expect(await getBooksMonth("2024-02")).toMatchObject({
      demo: false, summary: { grossCents: 10000, refundsCents: null, contributionCents: null },
    });
  });

  it("never substitutes sample numbers for missing or truncated records", async () => {
    transport.mockImplementation(async () => rows([], "*/3"));
    await expect(getBooksMonth(SAMPLE_MONTH)).rejects.toThrow("Incomplete books data");
    transport.mockImplementation(async () => rows([], "*/0"));
    expect(await getBooksMonth(SAMPLE_MONTH)).toMatchObject({
      demo: false, summary: { grossCents: 0, expensesCents: 0 },
    });
  });

  it("keeps the unconfigured demo offline", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    expect(await getBooksMonth(SAMPLE_MONTH)).toMatchObject({
      demo: true, summary: { grossCents: 47400, expensesCents: 17710 },
    });
    expect((await POST(request("POST", payment))).status).toBe(503);
    expect(transport).not.toHaveBeenCalled();
  });

  it("rejects invalid writes before querying the database", async () => {
    expect((await POST(request("POST", { ...payment, amount: "-1" }))).status).toBe(400);
    expect((await PATCH(request("PATCH", { id: "invalid" }))).status).toBe(400);
    expect(transport).not.toHaveBeenCalled();
  });

  it("records only validated fields and the authenticated user, handling duplicate submissions", async () => {
    transport.mockResolvedValueOnce(Response.json({ id: payment.id }));
    const response = await POST(request("POST", { ...payment, amount_cents: 99, created_by: "someone", voided_at: "now" }));
    expect(response.status).toBe(200);
    const [url, init] = transport.mock.calls[0];
    expect(new URL(url).pathname).toBe("/rest/v1/book_expenses");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({
      id: payment.id, vendor: "Mill", category: "Materials", spent_on: payment.spent_on,
      amount_cents: 1015, memo: "", created_by: "current-user", voided_at: null,
    });
    transport.mockResolvedValueOnce(Response.json({ code: "23505" }, { status: 409 }));
    expect((await POST(request("POST", payment))).status).toBe(409);
  });

  it("voids once without rewriting any previously recorded fields", async () => {
    transport.mockResolvedValueOnce(Response.json({ id: payment.id }));
    expect((await PATCH(request("PATCH", payment))).status).toBe(200);
    const [url, init] = transport.mock.calls[0];
    const params = new URL(url).searchParams;
    expect(params.get("id")).toBe("eq." + payment.id);
    expect(params.get("voided_at")).toBe("is.null");
    expect(init.method).toBe("PATCH");
    expect(JSON.parse(String(init.body))).toEqual({ voided_by: "current-user", voided_at: expect.any(String) });
    transport.mockResolvedValueOnce(Response.json(null));
    expect((await PATCH(request("PATCH", payment))).status).toBe(409);
  });
});
