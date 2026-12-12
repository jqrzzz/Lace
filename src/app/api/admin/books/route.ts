import type { NextRequest } from "next/server";
import { getAdminActor } from "@/lib/admin-auth";
import { getLaceDb } from "@/lib/db";
import { fail, ok } from "@/lib/api";
import { parseExpense, validId } from "@/lib/lace/books-ledger";

async function write(req: NextRequest, action: "record" | "void") {
  const actor = await getAdminActor(req);
  if (!actor) return fail("Please sign in again.", { status: 401 });
  if (actor.role !== "owner") return fail("Only the owner can manage books.", { status: 403 });
  const db = getLaceDb();
  if (!db) return fail("The books are unavailable.", { status: 503 });

  const body = await req.json().catch(() => null);
  const now = new Date().toISOString();
  if (action === "void") {
    if (!validId(body?.id)) return fail("Invalid expense ID.", { status: 400 });
    const { data, error } = await db.from("book_expenses")
      .update({ voided_at: now, voided_by: actor.id })
      .eq("id", body.id).is("voided_at", null).select("id").maybeSingle();
    if (error) return fail("We couldn’t void the expense. Refresh the books and check the entry.");
    if (!data) return fail("This entry is unavailable or already voided.", { status: 409 });
    return ok({ id: data.id });
  }

  let expense;
  try {
    expense = parseExpense(body, now.slice(0, 10));
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Please check this entry.", { status: 400 });
  }
  // Repeating a submission carries the same UUID, so a lost response
  // cannot create a second payment in the books.
  const { data, error } = await db.from("book_expenses")
    .insert({ ...expense, created_by: actor.id }).select("id").single();
  if (error?.code === "23505") {
    return fail("This entry was already recorded. Refresh your books before adding another.", { status: 409 });
  }
  if (error || !data) return fail("We couldn’t confirm the expense. Refresh the books and check the entry.");
  return ok({ id: data.id });
}

export function POST(req: NextRequest) {
  return write(req, "record");
}

export function PATCH(req: NextRequest) {
  return write(req, "void");
}
