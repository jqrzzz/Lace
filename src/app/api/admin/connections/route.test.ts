import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST, DELETE } from "./route";
import { authorizeStudio, generateStudioKey, listStudioKeys } from "@/lib/studio/access";
import { studioScopes } from "@/lib/studio/access-types";

const { actor, db, revalidatePath } = vi.hoisted(() => ({
  actor: vi.fn(), db: vi.fn(), revalidatePath: vi.fn(),
}));
vi.mock("@/lib/admin-auth", () => ({ getAdminActor: actor }));
vi.mock("@/lib/db", () => ({ getLaceDb: db }));
vi.mock("next/cache", () => ({ revalidatePath }));

const owner = { role: "owner", id: "11111111-1111-4111-a111-111111111111" };
const key = {
  name: "Studio assistant", scopes: ["operations", "sales"], prefix: "lace_sk_123456789abc",
  id: "22222222-2222-4222-a222-222222222222", created_at: "2026-01-01T00:00:00Z",
  expires_at: "2026-01-31T00:00:00Z", revoked_at: null, last_used_at: null,
};
const setup = { name: " Studio assistant ", scopes: key.scopes, days: 30 };
const rpc = vi.fn();
const from = vi.fn();
const request = (body: unknown, method = "POST") => new NextRequest("https://example.test/api/admin/connections", {
  method, headers: { "content-type": "application/json" }, body: JSON.stringify(body),
});

beforeEach(() => {
  actor.mockResolvedValue(owner);
  db.mockReturnValue({ rpc, from });
});
afterEach(() => vi.resetAllMocks());

describe("Owner access keys", () => {
  it.each([
    [null,401], [{ ...owner, role: "staff" },403], [{ ...owner, role: "viewer" },403], [{ ...owner, id: "demo" },403],
  ] as const)("denies management by %j", async (who, status) => {
    actor.mockResolvedValue(who);
    for (const response of [await POST(request(setup)), await DELETE(request({ id: key.id }, "DELETE"))]) {
      expect(response.status).toBe(status);
      expect(response.headers.get("cache-control")).toContain("no-store");
    }
    expect(db).not.toHaveBeenCalled();
  });

  it.each([
    { ...setup, days: 0 }, { ...setup, days: 91 }, { ...setup, days: 2.5 }, { ...setup, days: "2" },
    { ...setup, scopes: [] }, { ...setup, scopes: ["sales", "sales"] }, { ...setup, scopes: ["admin"] },
    { ...setup, scopes: "operations" }, { ...setup, owner_id: key.id }, { ...setup, name: "" },
    { ...setup, name: "A".repeat(65) }, { ...setup, name: "line\nbreak" }, { ...setup, name: "lace_sk_example" },
  ])("rejects invalid issuance %j", async body => {
    expect((await POST(request(body))).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("bounds the request and validates revocation", async () => {
    expect((await POST(request({ ...setup, name: "a".repeat(17000) }))).status).toBe(413);
    expect((await DELETE(request({ id: "bad" }, "DELETE"))).status).toBe(400);
    expect((await DELETE(request({ id: key.id, actor: key.id }, "DELETE"))).status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("returns the secret once, sending only the hash and public prefix to the DB", async () => {
    rpc.mockImplementation((_fn, args) => ({
      data: { ...key, secret_hash: args.p_hash, prefix: args.p_prefix, owner_id: owner.id },
    }));
    const response = await POST(request(setup));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    const { data } = await response.json();
    expect(data.secret).toMatch(/^lace_sk_[\da-f]{12}_[\w-]{43}$/);
    const prefix = data.secret.slice(0,20);
    const digest = createHash("sha256").update(data.secret).digest("hex");
    expect(data.key).toEqual({ ...key, prefix });
    expect(JSON.stringify(data)).not.toContain(digest);
    expect(rpc).toHaveBeenCalledWith("issue_studio_key", {
      p_actor: owner.id, p_prefix: prefix, p_hash: digest, p_name: key.name, p_scopes: key.scopes, p_days: 30,
    });
    expect(JSON.stringify(rpc.mock.calls)).not.toContain(data.secret);
    expect(revalidatePath).toHaveBeenCalledWith("/admin/connections");
  });

  it("withholds secrets on incomplete DB responses and hides provider errors", async () => {
    rpc.mockResolvedValueOnce({ data: key }).mockRejectedValueOnce(new Error("sensitive"));
    for (const requestBody of [setup, setup]) {
      const res = await POST(request(requestBody));
      expect(res.status).toBe(503);
      expect(await res.text()).not.toMatch(/sensitive|lace_sk_/);
    }
  });

  it("revokes a key belonging to the current owner and handles concurrent changes", async () => {
    rpc.mockResolvedValueOnce({ data: key.expires_at }).mockResolvedValueOnce({ error: { code: "P0002" } })
      .mockResolvedValueOnce({ error: { code: "42501" } });
    for (const status of [200,409,403]) {
      expect((await DELETE(request({ id: key.id }, "DELETE"))).status).toBe(status);
    }
    expect(rpc).toHaveBeenCalledWith("revoke_studio_key", { p_actor: owner.id, p_key: key.id });
    expect(revalidatePath).toHaveBeenCalledTimes(1);
  });

  it("lists only public key fields for a verified owner and rejects truncated lists", async () => {
    const select = vi.fn().mockReturnThis(), eq = vi.fn().mockReturnThis();
    const range = vi.fn().mockResolvedValueOnce({ count: 1, data: [{ ...key, secret_hash: "sensitive" }] })
      .mockResolvedValueOnce({ count: 2, data: [key] }).mockResolvedValueOnce({ count: 2, data: [] });
    from.mockReturnValue({ select, eq, order: vi.fn().mockReturnThis(), range });
    expect(await listStudioKeys(owner.id)).toEqual([key]);
    expect(select.mock.calls[0][0]).not.toContain("secret_hash");
    expect(eq).toHaveBeenCalledWith("owner_id", owner.id);
    expect(eq).toHaveBeenCalledWith("app_users.role", "owner");
    await expect(listStudioKeys(owner.id)).rejects.toThrow("Couldn’t load all");
  });
});

describe("Studio authentication", () => {
  const url = "https://example.test/api/studio";
  const token = generateStudioKey();
  const headers = { authorization: "Bearer " + token.secret };
  const valid = { status: 200, id: key.id, owner_id: owner.id, scopes: ["operations"] };
  it("rejects cookies, query parameters, JWTs and sample values without contacting storage", async () => {
    for (const authorization of ["",token.secret,"Basic " + token.secret,"Bearer a.b.c","Bearer demo-key","Bearer " + token.secret + ",Bearer two"]) {
      const req = new Request(url + "?key=" + token.secret, { headers: { cookie: token.secret, authorization } });
      expect(await authorizeStudio(req)).toEqual({ ok: false, status: 401 });
    }
    expect(db).not.toHaveBeenCalled();
    expect(actor).not.toHaveBeenCalled();
  });
  it("uses a unique secret and hashes the full bearer value on every call", async () => {
    expect(generateStudioKey().secret).not.toBe(token.secret);
    rpc.mockResolvedValue({ data: valid });
    expect(await authorizeStudio(new Request(url, { headers }))).toEqual({
      ok: true, keyId: key.id, ownerId: owner.id, scopes: valid.scopes,
    });
    for (const scope of studioScopes) {
      const result = await authorizeStudio(new Request(url, { headers }), scope);
      if (scope === "operations") expect(result.ok).toBe(true);
      else expect(result).toEqual({ ok: false, status: 403 });
    }
    expect(rpc).toHaveBeenCalledTimes(1 + studioScopes.length);
    expect(rpc).toHaveBeenCalledWith("use_studio_key", { p_hash: token.digest });
    expect(JSON.stringify(rpc.mock.calls)).not.toContain(token.secret);
  });
  it("fails closed on malformed auth results, unavailable DB, expired or revoked credentials and rate limits", async () => {
    rpc.mockResolvedValueOnce({ data: { status: 401 } }).mockResolvedValueOnce({ data: { status: 429 } })
      .mockResolvedValueOnce({ data: { ...valid, scopes: ["admin"] } }).mockResolvedValueOnce({ data: valid, error: {} })
      .mockRejectedValueOnce(new Error("sensitive"));
    for (const status of [401,429,503,503,503]) {
      expect(await authorizeStudio(new Request(url, { headers }))).toEqual({ ok: false, status });
    }
    db.mockReturnValue(null);
    expect(await authorizeStudio(new Request(url, { headers }))).toEqual({ ok: false, status: 503 });
  });
});
