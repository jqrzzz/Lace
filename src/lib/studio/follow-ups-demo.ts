import { allowsDecision, parseDecision, parseStudioDraft, type Decision, type FollowUp, type StudioDraft } from "./follow-ups-shared";

export function sampleTasks(today: string): FollowUp[] {
  const date = (offset: number) => new Date(Date.parse(today) + offset * 86400000).toISOString().slice(0, 10);
  const item = (n: number, values: Pick<FollowUp, "status" | "topic" | "title" | "details" | "due_on">): FollowUp => ({
    id: "00000000-0000-4000-8000-00000000000" + n,
    source: values.status === "review" ? "integration" : "owner", revision: values.status === "done" ? 2 : 1,
    created_at: date(-n) + "T10:00:00Z", updated_at: date(-n) + "T10:00:00Z", ...values,
  });
  return [
    item(1, { status: "review", topic: "traveler", title: "Review a Manila design suggestion",
      details: "Compare the contributor’s suggested church window detail with the current border sketch. Check permissions before featuring the story.", due_on: today }),
    item(2, { status: "review", topic: "stock", title: "Check the Pearl White shelf count",
      details: "Count the Grace veils in Pearl White and compare the quantity with the most recent delivery before placing another order.", due_on: date(2) }),
    item(3, { status: "todo", topic: "partner", title: "Prepare questions for a parish visit",
      details: "Ask about preferred colors, volunteer availability and a good month to deliver matched gifts.", due_on: date(-1) }),
    item(4, { status: "todo", topic: "customer", title: "Review veil care instructions",
      details: "Check the hand-washing advice on the packaging against the store’s care guide.", due_on: date(5) }),
    item(5, { status: "done", topic: "other", title: "Organize the sample book",
      details: "Group the latest lace swatches by destination.", due_on: null }),
  ];
}

export function parseSampleRows(snapshot: string | null, fallback: FollowUp[]): FollowUp[] {
  if (!snapshot) return fallback;
  try {
    const rows: FollowUp[] = JSON.parse(snapshot);
    if (!Array.isArray(rows) || new Set(rows.map(row => row.id)).size !== rows.length) return fallback;
    for (const row of rows) {
      if (!parseDecision({ id: row.id, revision: 1, next: "todo" }) ||
          !["todo", "review", "dismissed", "done"].includes(row.status) || ![1,2,3].includes(row.revision) ||
          !["owner", "integration"].includes(row.source) || !Number.isFinite(Date.parse(row.created_at)) ||
          !Number.isFinite(Date.parse(row.updated_at)) ||
          !parseStudioDraft({ requestId: row.id, title: row.title, details: row.details, topic: row.topic, dueOn: row.due_on })) return fallback;
    }
    return rows;
  } catch { return fallback; }
}

export function applySample(rows: FollowUp[], input: StudioDraft | Decision): FollowUp[] {
  const now = new Date().toISOString();
  if ("requestId" in input) {
    if (rows.some(row => row.id === input.requestId)) return rows;
    return [{
      id: input.requestId, title: input.title, topic: input.topic, details: input.details, due_on: input.dueOn ?? null,
      status: "todo", source: "owner", revision: 1, created_at: now, updated_at: now,
    }, ...rows];
  }
  const row = rows.find(item => item.id === input.id);
  if (!row || row.revision !== input.revision || !allowsDecision(row.status, input.next)) {
    throw new Error("Refresh before changing this task.");
  }
  return rows.map(item => item.id !== input.id ? item : {
    ...item, status: input.next, revision: input.revision + 1, updated_at: now,
  });
}
