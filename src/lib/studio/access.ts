import { createHash, randomBytes } from "node:crypto";
import { getLaceDb } from "@/lib/db";
import { studioId, validKeyName, validScopes, type StudioKey, type StudioScope } from "./access-types";

export type { StudioKey, StudioScope } from "./access-types";

type StudioAccess =
  | { ok: true; keyId: string; ownerId: string; scopes: StudioScope[] }
  | { ok: false; status: 401 | 403 | 429 | 503 };

const hash = (value: string) => createHash("sha256").update(value).digest("hex");

export function generateStudioKey() {
  const prefix = "lace_sk_" + randomBytes(6).toString("hex");
  const secret = prefix + "_" + randomBytes(32).toString("base64url");
  return { secret, prefix, digest: hash(secret) };
}

// Do not authenticate an integration using browser cookies, admin JWTs,
// demo sessions or URL parameters. Validation, expiry and rate limits run
// against the database on each request and are shared across instances.
export async function authorizeStudio(req: Request, required?: StudioScope): Promise<StudioAccess> {
  const match = /^Bearer (lace_sk_[0-9a-f]{12}_[A-Za-z0-9_-]{43})$/i.exec(req.headers.get("authorization") ?? "");
  if (!match) return { ok: false, status: 401 };
  try {
    const db = getLaceDb();
    if (!db) return { ok: false, status: 503 };
    const { data, error } = await db.rpc("use_studio_key", { p_hash: hash(match[1]) });
    if (error || !data) return { ok: false, status: 503 };
    if (data.status === 401 || data.status === 429) return { ok: false, status: data.status };
    if (data.status !== 200 || !studioId(data.id) || !studioId(data.owner_id) || !validScopes(data.scopes)) {
      return { ok: false, status: 503 };
    }
    if (required !== undefined && !data.scopes.includes(required)) return { ok: false, status: 403 };
    return { ok: true, keyId: data.id, ownerId: data.owner_id, scopes: data.scopes };
  } catch {
    return { ok: false, status: 503 };
  }
}

function timestamp(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

// Explicit projection even for RPC responses. Never return a spread of a
// credential row to a client component.
export function publicKeyDetails(row: unknown): StudioKey {
  if (!row || typeof row !== "object") throw new Error("Missing key details.");
  const { id, name, prefix, scopes, created_at, expires_at, last_used_at, revoked_at } = row as Partial<StudioKey>;
  if (!studioId(id) || !validKeyName(name) || !prefix || !/^lace_sk_[0-9a-f]{12}$/.test(prefix) ||
      !validScopes(scopes) || !timestamp(created_at) || !timestamp(expires_at) ||
      (last_used_at !== null && !timestamp(last_used_at)) || (revoked_at !== null && !timestamp(revoked_at))) {
    throw new Error("Incomplete key details.");
  }
  return { id, name, prefix, scopes, created_at, expires_at, last_used_at, revoked_at };
}

export async function listStudioKeys(ownerId: string): Promise<StudioKey[]> {
  const db = getLaceDb();
  if (!db || !studioId(ownerId)) throw new Error("Key management unavailable.");
  const rows: StudioKey[] = [];
  let count: number | null = null;
  do {
    const result = await db.from("studio_keys")
      .select("id,name,prefix,scopes,created_at,expires_at,last_used_at,revoked_at,app_users!inner(role)", { count: "exact" })
      .eq("owner_id", ownerId).eq("app_users.role", "owner")
      .order("created_at", { ascending: false }).order("id").range(rows.length, rows.length + 199);
    if (result.error || !result.data || result.count == null || (count != null && count !== result.count) ||
        (result.count > rows.length && !result.data.length)) throw new Error("Couldn’t load all access keys.");
    count = result.count;
    rows.push(...result.data.map(publicKeyDetails));
  } while (rows.length < count);
  if (rows.length !== count || new Set(rows.map(r => r.id)).size !== count) throw new Error("Access keys changed during loading.");
  return rows;
}
