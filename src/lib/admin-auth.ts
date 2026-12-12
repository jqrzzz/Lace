// ─────────────────────────────────────────────────────────────
// Lace — Admin authentication helpers (server-only).
//
// Two server entry points, one shared bootstrap:
//
//   getAdminActor(req)         — for API routes. Reads the Supabase
//                                 JWT from the Authorization header,
//                                 validates, returns the app_users
//                                 row (or null).
//
//   getAdminActorFromCookies() — for server components. Reads the
//                                 Supabase auth cookie via
//                                 next/headers, validates, returns
//                                 the app_users row (or null).
//
// Both eventually call provisionOrFetchAppUser() which is the single
// source of truth for first-owner bootstrap and app_users lookup.
//
// First-owner bootstrap:
//   - Only the verified LACE_OWNER_EMAIL can bootstrap ownership.
//   - If unset, new accounts are viewers. Linked roles are managed
//     explicitly in lace.app_users, independently of the env var.
// ─────────────────────────────────────────────────────────────

import { NextRequest } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { getLaceDb, type LaceServiceClient } from "./db";

export type ActorRole = "owner" | "staff" | "viewer";

export interface AdminActor {
  /** lace.app_users.id (uuid) */
  id: string;
  /** lace.app_users.auth_user_id — maps to auth.users.id. Null for
   *  rows provisioned before they ever signed in. */
  auth_user_id: string | null;
  email: string;
  name: string | null;
  role: ActorRole;
  confirm_money_actions: boolean;
  confirm_destructive: boolean;
  daily_briefing_enabled: boolean;
}

/** Human-readable label for audit_log.actor_label. */
export function actorLabel(actor: AdminActor): string {
  if (actor.name) return `${actor.name} (${actor.role})`;
  return `${actor.email} (${actor.role})`;
}

function extractJwt(req: NextRequest): string | null {
  const auth = req.headers.get("authorization");
  if (!auth) return null;
  const match = /^Bearer\s+(.+)$/i.exec(auth.trim());
  return match ? match[1] : null;
}

const ACTOR_COLS =
  "id, auth_user_id, email, name, role, confirm_money_actions, confirm_destructive, daily_briefing_enabled";

/**
 * Given a validated Supabase auth user, find or provision the
 * matching lace.app_users row. Shared by every entry point so the
 * first-owner rules apply once.
 */
async function provisionOrFetchAppUser(
  db: LaceServiceClient,
  user: User,
): Promise<AdminActor | null> {
  if (!user.email || !user.email_confirmed_at) return null;
  const email = user.email.toLowerCase();
  const ownerEmail = process.env.LACE_OWNER_EMAIL?.trim().toLowerCase();

  // Find existing app_user by auth_user_id (preferred) or email.
  const existingByAuth = await db
    .from("app_users")
    .select(ACTOR_COLS)
    .eq("auth_user_id", user.id)
    .maybeSingle();
  if (existingByAuth.error) return null;
  if (existingByAuth.data) return existingByAuth.data as AdminActor;
  const existingByEmail = await db
    .from("app_users")
    .select(ACTOR_COLS)
    .eq("email", email)
    .maybeSingle();
  if (existingByEmail.error) return null;
  if (existingByEmail.data) {
    const row = existingByEmail.data as AdminActor;
    // A pre-provisioned row can be linked once. A recycled email
    // must never transfer a linked role to another Supabase user.
    if (row.auth_user_id || (row.role === "owner" && email !== ownerEmail)) {
      return null;
    }
    const linked = await db
      .from("app_users")
      .update({ auth_user_id: user.id })
      .eq("id", row.id)
      .eq("email", email)
      .eq("role", row.role)
      .is("auth_user_id", null)
      .select(ACTOR_COLS)
      .maybeSingle();
    return linked.error ? null : (linked.data as AdminActor | null);
  }

  const role: ActorRole = email === ownerEmail ? "owner" : "viewer";
  const insert = await db
    .from("app_users")
    .insert({
      auth_user_id: user.id,
      email,
      name:
        (user.user_metadata?.name as string | undefined) ??
        (user.user_metadata?.full_name as string | undefined) ??
        null,
      role,
    })
    .select(ACTOR_COLS)
    .single();
  if (insert.error || !insert.data) {
    console.error("[admin-auth] failed to provision app_user:", insert.error);
    return null;
  }
  return insert.data as AdminActor;
}

/**
 * Validate a Supabase JWT pulled from the request's Authorization
 * header (API-route flavor). Returns the app_users row or null.
 */
export async function getAdminActor(
  req: NextRequest,
): Promise<AdminActor | null> {
  const jwt = extractJwt(req);
  if (!jwt) return null;
  const db = getLaceDb();
  if (!db) return null;

  const {
    data: { user },
    error,
  } = await db.auth.getUser(jwt);
  if (error || !user) return null;
  return provisionOrFetchAppUser(db, user);
}

/**
 * Server-component flavor: reads the Supabase auth cookie via
 * next/headers, validates it, returns the app_users row or null.
 * Use this from `/admin/*` server components and the admin layout.
 */
export async function getAdminActorFromCookies(): Promise<AdminActor | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  const db = getLaceDb();
  if (!db) return null;

  const cookieStore = await cookies();
  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll() {
        return cookieStore.getAll().map((c) => ({
          name: c.name,
          value: c.value,
        }));
      },
      // Server components can't write cookies. Anything that needs
      // to write (e.g. token refresh) happens in middleware.
      setAll() {
        /* no-op in server components */
      },
    },
  });

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;
  return provisionOrFetchAppUser(db, user);
}

/**
 * Helper for route handlers: returns the actor or null. Routes that
 * need a guaranteed actor should check for null themselves and
 * return a 401 — keeps the response shape under their control.
 */
export async function requireAdminActor(
  req: NextRequest,
): Promise<AdminActor | null> {
  return getAdminActor(req);
}
