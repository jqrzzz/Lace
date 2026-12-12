import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeMockDb } from "@/test/supabase-mock";
import { sendEmail } from "@/lib/email";
import { writeAudit } from "@/lib/agent/store";
import { POST } from "./route";

let database: ReturnType<typeof makeMockDb>;
vi.mock("@/lib/db", () => ({ getLaceDb: () => database.db }));
vi.mock("@/lib/admin-auth", () => ({
  getAdminActor: async () => ({ role: "staff", name: "Editor" }),
  actorLabel: () => "Editor (staff)",
}));
vi.mock("@/lib/email", () => ({ sendEmail: vi.fn(), wrapReplyHtml: vi.fn() }));
vi.mock("@/lib/agent/store", () => ({ writeAudit: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const message = {
  id: "m-1",
  subject: "Traveler Collection",
  email: "traveler@example.com",
};
const reply = "Thank you for sending your idea.";

function sendReply() {
  const request = new NextRequest("https://lace.test/api/admin/inbox/m-1/send", {
    method: "POST",
    body: JSON.stringify({ reply }),
  });
  return POST(request, { params: Promise.resolve({ id: message.id }) });
}

describe("inbox delivery confirmation", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    database = makeMockDb({
      selects: { contact_messages: { data: message } },
      updates: { contact_messages: { data: message } },
    });
  });

  it.each([
    { outcome: "simulation", result: { simulated: true, id: null }, status: 503 },
    { outcome: "provider failure", result: { simulated: false, id: null, error: "private details" }, status: 502 },
    { outcome: "missing receipt", result: { simulated: false, id: null }, status: 502 },
    { outcome: "empty receipt", result: { simulated: false, id: " " }, status: 502 },
  ])("leaves the draft and status intact after $outcome", async ({ result, status }) => {
    vi.mocked(sendEmail).mockResolvedValue(result);
    const response = await sendReply();
    expect(response.status).toBe(status);
    const body = await response.json();
    expect(body).toMatchObject({ ok: false, error: expect.stringMatching(/draft/i) });
    expect(body.error).not.toContain("private details");
    expect(database.calls.map((c) => c.op)).toEqual(["select"]);
    expect(writeAudit).not.toHaveBeenCalled();
  });

  it("clears the draft and records the receipt on acceptance", async () => {
    vi.mocked(sendEmail).mockResolvedValue({ simulated: false, id: "receipt-1" });
    const response = await sendReply();
    expect(response.status).toBe(200);
    expect(sendEmail).toHaveBeenCalledWith(expect.objectContaining({
      to: message.email, subject: "Re: Traveler Collection", text: reply,
    }));
    expect(database.calls[1]).toMatchObject({
      table: "contact_messages", op: "update", filters: { id: message.id },
      payload: { reply_sent: reply, reply_draft: null, status: "replied" },
    });
    expect(writeAudit).toHaveBeenCalledWith(expect.objectContaining({
      action: "inbox.replied",
      metadata: expect.objectContaining({ resend_id: "receipt-1", simulated: false }),
    }));
  });
});
