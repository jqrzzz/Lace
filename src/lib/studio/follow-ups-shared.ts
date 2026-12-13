import { looksLikeCredential } from "@/lib/agent/sensitive";

export const topics = {
  traveler: "Traveler contributors",
  partner: "Church partnerships",
  customer: "Customer care",
  stock: "Stock",
  purchasing: "Purchasing",
  production: "Production",
  marketing: "Marketing",
  giving: "Giving",
  other: "Other",
};
export type Topic = keyof typeof topics;
export type StudioDraft = {
  requestId: string;
  title: string;
  details: string;
  topic: Topic;
  dueOn?: string | null;
};

export const starters: Partial<Record<Topic, Pick<StudioDraft, "title" | "details">>> = {
  purchasing: {
    title: "Prepare a request for a quote",
    details: "Check sales, held units and deliveries already in transit. List quantities by SKU and ask for landed costs, minimums and lead times. Review terms before contacting a supplier.",
  },
  production: {
    title: "Review the sample before cutting",
    details: "Check the shoulder-length drape, color, embroidered motif and 19 mm rosette pendant. Record the metal, weight and finish. Test the two eyelet stitches, drape, snagging and washing before approving a batch.",
  },
  marketing: {
    title: "Review campaign copy in English and Spanish",
    details: "Check current prices and available colors. Verify photo rights, story consent and bilingual wording. Keep community details private and ask the owner to approve both versions before publication.",
  },
  giving: {
    title: "Reconcile outstanding veils",
    details: "Match pending veils to a community, check shipping progress and verify delivery evidence in the private ledger. Confirm consent separately before sharing any story.",
  },
};

export type FollowUp = Omit<StudioDraft, "requestId" | "dueOn"> & {
  id: string;
  source: "owner" | "integration";
  status: "review" | "todo" | "done" | "dismissed";
  due_on: string | null;
  revision: number;
  created_at: string;
  updated_at: string;
};

export type Decision = { id: string; revision: number; next: "todo" | "done" | "dismissed" };

export function isTopic(input: unknown): input is Topic {
  return typeof input === "string" && Object.hasOwn(topics, input);
}

function validDate(value: unknown) {
  if (typeof value !== "string" || !/^[1-9]\d{3}-\d\d-\d\d$/.test(value)) return false;
  const day = new Date(value);
  return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === value;
}

function record(input: unknown, allowed: string[]): input is Record<string, unknown> {
  return input !== null && typeof input === "object" && !Array.isArray(input)
    && Object.keys(input).every(key => allowed.includes(key));
}

export function parseStudioDraft(raw: unknown): StudioDraft | null {
  if (!record(raw, ["requestId", "title", "details", "topic", "dueOn"])) return null;
  const { requestId, topic, dueOn } = raw;
  if (typeof requestId !== "string" || !/^[a-zA-Z0-9_-]{8,80}$/.test(requestId) || !isTopic(topic) ||
      typeof raw.title !== "string" || typeof raw.details !== "string" ||
      (dueOn != null && !validDate(dueOn))) return null;
  const title = raw.title.trim();
  const details = raw.details.replace(/\r\n/g, "\n").trim();
  if ([title, details, requestId].some(looksLikeCredential)) return null;
  if (title.length < 3 || title.length > 100 || !details || details.length > 1000 ||
      /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(title + details.replaceAll("\n", ""))) return null;
  return { requestId, topic, title, details, dueOn: typeof dueOn === "string" ? dueOn : null };
}

export function parseDecision(raw: unknown): Decision | null {
  if (!record(raw, ["id", "revision", "next"])) return null;
  const { id, revision, next } = raw;
  if (typeof id !== "string" || !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id) ||
      (revision !== 1 && revision !== 2) ||
      (next !== "todo" && next !== "done" && next !== "dismissed")) return null;
  return { id, revision, next };
}

export function allowsDecision(status: FollowUp["status"], next: Decision["next"]) {
  return (status === "review" && (next === "todo" || next === "dismissed")) ||
    (status === "todo" && (next === "done" || next === "dismissed"));
}

export const historyLimit = 50;
