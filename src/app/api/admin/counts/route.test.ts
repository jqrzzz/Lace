import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { makeMockDb } from "@/test/supabase-mock";
import { GET } from "./route";

const { actor, database } = vi.hoisted(() => ({
  actor: vi.fn(),
  database: vi.fn(),
}));
vi.mock("@/lib/admin-auth", () => ({ getAdminActor: actor }));
vi.mock("@/lib/db", () => ({ getLaceDb: database }));

const request = () => GET(new NextRequest("https://example.com/api/admin/counts"));

describe("admin queue badges", () => {
  it.each([
    [null, 401],
    [{ role: "viewer" }, 403],
  ] as const)("rejects %j before reading the queues", async (user, status) => {
    actor.mockResolvedValueOnce(user);
    database.mockClear();
    expect((await request()).status).toBe(status);
    expect(database).not.toHaveBeenCalled();
  });

  it.each(["staff", "owner"])("only fetches counts for %s", async (role) => {
    actor.mockResolvedValueOnce({ role });
    const { db, calls } = makeMockDb({
      selects: {
        agent_approvals: { data: null, count: 3 },
        contact_messages: { data: null, count: 4 },
        mission_gifts: { data: null, count: 0 },
      },
    });
    database.mockReturnValueOnce(db);
    const response = await request();
    expect(response.status).toBe(200);
    expect((await response.json()).data.counts).toEqual({
      approvals_pending: 3,
      inbox_new: 4,
      mission_pending: 0,
    });
    expect(calls).toMatchObject([
      { table: "agent_approvals", countOnly: true, filters: { status: "pending" } },
      { table: "contact_messages", countOnly: true, filters: { status: "new" } },
      { table: "mission_gifts", countOnly: true, filters: { status: "pending" } },
    ]);
  });

  it("distinguishes an unavailable count from an empty queue", async () => {
    actor.mockResolvedValueOnce({ role: "owner" });
    const { db } = makeMockDb({
      selects: { contact_messages: { data: null, error: new Error("offline") } },
    });
    database.mockReturnValueOnce(db);
    expect((await request()).status).toBe(503);
  });
});
