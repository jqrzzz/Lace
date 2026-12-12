import type { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminActor } from "@/lib/admin-auth";
import { fail, ok } from "@/lib/api";
import { getLaceDb } from "@/lib/db";
import { generateStudioKey, publicKeyDetails } from "@/lib/studio/access";
import { readStudioBody } from "@/lib/studio/body";
import { validScopes, validKeyName, studioId } from "@/lib/studio/access-types";

const denied = () => fail("Only owners can manage access keys.", { status: 403 });
const unavailable = () => fail("Couldn’t confirm the change. Refresh to check your keys before trying again.", { status: 503 });

async function manage(req: NextRequest, action: "issue" | "revoke") {
  const actor = await getAdminActor(req);
  if (!actor) return fail("Sign in to manage access keys.", { status: 401 });
  if (actor.role !== "owner" || !studioId(actor.id)) return denied();
  const db = getLaceDb();
  if (!db) return unavailable();
  const parsed = await readStudioBody(req);
  if (!parsed.ok) return fail("Provide a small JSON request.", { status: parsed.status });
  if (!parsed.value || typeof parsed.value !== "object" || Array.isArray(parsed.value)) return fail("Invalid request.", { status: 400 });
  const body = parsed.value as Record<string, unknown>;

  if (action === "revoke") {
    if (Object.keys(body).length !== 1 || !studioId(body.id)) return fail("Choose a key to revoke.", { status: 400 });
    const { data, error } = await db.rpc("revoke_studio_key", { p_actor: actor.id, p_key: body.id });
    if (error?.code === "42501") return denied();
    if (error?.code === "P0002") return fail("Key unavailable or already revoked. Refresh to check.", { status: 409 });
    if (error || typeof data !== "string" || !Number.isFinite(Date.parse(data))) return unavailable();
    revalidatePath("/admin/connections");
    return ok({ revoked_at: data });
  }

  const { name, scopes, days } = body;
  if (Object.keys(body).length !== 3 || !validKeyName(name) || !validScopes(scopes) ||
      typeof days !== "number" || !Number.isInteger(days) || days < 1 || days > 90) {
    return fail("Check the key name, permissions and lifetime of 1 to 90 days.", { status: 400 });
  }
  const { prefix, secret, digest } = generateStudioKey();
  const { data, error } = await db.rpc("issue_studio_key", {
    p_actor: actor.id, p_name: name.trim(), p_scopes: scopes, p_days: days, p_prefix: prefix, p_hash: digest,
  });
  if (error?.code === "42501") return denied();
  if (error || !data) return unavailable();
  const key = publicKeyDetails(data);
  if (key.prefix !== prefix || key.scopes.length !== scopes.length || key.scopes.some(s => !scopes.includes(s))) {
    return unavailable();
  }
  revalidatePath("/admin/connections");
  return ok({ key, secret });
}

async function respond(req: NextRequest, action: "issue" | "revoke") {
  const result = await manage(req, action).catch(unavailable);
  result.headers.set("Cache-Control", "private, no-store");
  return result;
}

export function POST(req: NextRequest) {
  return respond(req, "issue");
}

export function DELETE(req: NextRequest) {
  return respond(req, "revoke");
}
