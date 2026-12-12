import { getLaceDb, type LaceServiceClient } from "@/lib/db";
import { GIFTED_COMMUNITIES } from "@/lib/gifted";
import type { MissionGiftStatus, MissionRecipientSummary } from "./types";

export const MISSION_PAGE_SIZE = 20;
export type MissionView = "pending" | "assigned" | "delivered" | "communities";
type GiftView = Exclude<MissionView, "communities">;
type SummaryRow = {
  quantity: number;
  status: MissionGiftStatus;
  recipient_id: string | null;
};
type Community = Pick<MissionRecipientSummary, "id" | "community" | "city" | "country" | "flag_emoji">;
type Gift = SummaryRow & {
  id: string;
  created_at: string;
  allocated_at: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  story: string | null;
  orders: {
    order_number: string | null;
    customer_name: string | null;
    customer_email: string;
  } | null;
  mission_recipients: Pick<Community, "community" | "city" | "country"> | null;
};

const sampleDeliveries = GIFTED_COMMUNITIES.map<Gift>((c) => ({
  id: c.id,
  status: "delivered",
  quantity: c.veilsGifted,
  recipient_id: c.id,
  created_at: c.date,
  allocated_at: null,
  shipped_at: null,
  delivered_at: c.date,
  story: c.story,
  orders: null,
  mission_recipients: { community: c.community, city: c.city, country: c.country },
})).sort((a, b) => b.created_at.localeCompare(a.created_at));

type Batch<T> = { data: T[] | null; count: number | null; error: unknown };

// PostgREST aggregate functions aren't enabled by default. Read narrow,
// consistently ordered ranges, advancing by what the server actually
// returned. A server cap smaller than the requested range is not EOF.
async function* batches<T>(
  read: (from: number, to: number) => PromiseLike<Batch<T>>,
  start = 0,
  end = Infinity,
  expected?: number,
) {
  let offset = start;
  while (offset < Math.min(end, expected ?? Infinity)) {
    const { data, count, error } = await read(offset, Math.min(offset + 1000, end) - 1);
    if (error || !Array.isArray(data) || count === null || !Number.isSafeInteger(count) ||
      count < 0 || (expected !== undefined && count !== expected)) {
      throw new Error("Could not load a complete mission report.");
    }
    expected = count;
    if ((!data.length && offset < count) || offset + data.length > Math.min(count, end)) {
      throw new Error("Incomplete mission records.");
    }
    yield data;
    offset += data.length;
  }
}

export async function getMissionTotals(db = getLaceDb()) {
  const totals = {
    demo: !db,
    committed: 0, pending: 0, assigned: 0, delivered: 0,
    counts: { pending: 0, assigned: 0, delivered: 0 },
    byRecipient: new Map<string, number>(),
  };
  // Use the gift ledger for all quantities, including deliveries to
  // retired communities. Recipient rollups may contain seeded examples.
  const pages = db ? batches<SummaryRow>((from, to) => db
    .from("mission_gifts")
    .select("quantity, status, recipient_id", { count: "exact" })
    .order("id")
    .range(from, to)) : [sampleDeliveries];

  for await (const rows of pages) {
    for (const { quantity, status, recipient_id } of rows) {
      const group = status === "allocated" || status === "shipped" ? "assigned" : status;
      if (!Number.isSafeInteger(quantity) || quantity <= 0 ||
        !Object.hasOwn(totals.counts, group) || !Number.isSafeInteger(totals.committed + quantity)) {
        throw new Error("Invalid mission gift.");
      }
      totals.counts[group]++;
      totals[group] += quantity;
      totals.committed += quantity;
      if (status === "delivered" && recipient_id) {
        totals.byRecipient.set(recipient_id, (totals.byRecipient.get(recipient_id) ?? 0) + quantity);
      }
    }
  }
  return totals;
}

async function activeCommunities(db: LaceServiceClient | null): Promise<Community[]> {
  if (!db) return GIFTED_COMMUNITIES.map(({ id, community, city, country, flag }) =>
    ({ id, community, city, country, flag_emoji: flag }));
  const communities: Community[] = [];
  for await (const rows of batches<Community>((from, to) => db
    .from("mission_recipients")
    .select("id, community, city, country, flag_emoji", { count: "exact" })
    .eq("active", true)
    .order("community")
    .order("id")
    .range(from, to))) {
    communities.push(...rows);
  }
  return communities;
}

async function giftPage(db: LaceServiceClient, view: GiftView, start: number, count: number) {
  const dateField = { pending: "created_at", assigned: "allocated_at", delivered: "delivered_at" };
  const gifts: Gift[] = [];
  for await (const rows of batches<Gift>((from, to) => {
    let query = db.from("mission_gifts")
      .select(`
        id, quantity, status, recipient_id, created_at, allocated_at, shipped_at, delivered_at, story,
        orders (order_number, customer_name, customer_email), mission_recipients (community, city, country)
      `, { count: "exact" });
    query = view === "assigned"
      ? query.in("status", ["allocated", "shipped"])
      : query.eq("status", view);
    return query.order(dateField[view], { ascending: view !== "delivered", nullsFirst: false })
      .order("id")
      .range(from, to)
      .overrideTypes<Gift[], { merge: false }>();
  }, start, start + MISSION_PAGE_SIZE, count)) {
    gifts.push(...rows);
  }
  return gifts;
}

export async function getMissionPage(view: MissionView, requestedPage: number) {
  const db = getLaceDb();
  const [totals, communities] = await Promise.all([getMissionTotals(db), activeCommunities(db)]);
  const counts = { ...totals.counts, communities: communities.length };
  const pages = Math.max(1, Math.ceil(counts[view] / MISSION_PAGE_SIZE));
  const page = Number.isSafeInteger(requestedPage) ? Math.max(1, Math.min(requestedPage, pages)) : 1;
  const start = (page - 1) * MISSION_PAGE_SIZE;
  const gifts = view === "communities" ? []
    : db ? await giftPage(db, view, start, counts[view])
    : view === "delivered" ? sampleDeliveries.slice(start, start + MISSION_PAGE_SIZE) : [];

  return {
    totals, counts, page, pages, gifts,
    communities: view === "communities" ? communities.slice(start, start + MISSION_PAGE_SIZE) : communities,
  };
}
