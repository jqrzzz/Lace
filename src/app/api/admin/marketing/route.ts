import type { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminActor } from "@/lib/admin-auth";
import { getLaceDb } from "@/lib/db";
import { fail, ok } from "@/lib/api";
import { parseCampaign } from "@/lib/lace/marketing";

export async function POST(req: NextRequest) {
  const owner = await getAdminActor(req);
  if (!owner) return fail("Sign in to continue.", { status: 401 });
  if (owner.role !== "owner" || owner.id === "demo") return fail("Owner access required.", { status: 403 });
  const campaign = parseCampaign(await req.json().catch(() => null));
  if (!campaign) return fail("Check the date, stage and both versions of the copy.", { status: 400 });
  const db = getLaceDb();
  if (!db) return fail("Marketing is unavailable.", { status: 503 });
  try {
    const {data, error} = await db.rpc("save_campaign", { p_owner: owner.id, p_item: campaign });
    if (error?.code === "42501") return fail("Owner access required.", { status: 403 });
    if (error?.code === "LC409") return fail("The saved campaign changed. Reload and review its latest copy.", { status: 409 });
    if (error || data?.id !== campaign.id || data?.revision !== campaign.revision + 1) throw new Error("Unconfirmed save");
    revalidatePath("/admin/marketing");
    return ok({ id: data.id, revision: data.revision });
  } catch {
    return fail("Couldn’t confirm this save. Reload the calendar before retrying.", {status: 503});
  }
}
