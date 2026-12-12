import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CustomerOrderRow, CustomerInboxRow } from "@/lib/lace/types";
import { sampleTasks } from "@/lib/studio/follow-ups-demo";
import { careSummary, makeReminder, reasons, reminderPath, recentReminders } from "./care";
import { careHistory, customerAccess } from "./access";

const mocks = vi.hoisted(() => ({auth: vi.fn(), live: vi.fn(), db: vi.fn()}));
vi.mock("@/lib/db", () => ({getLaceDb: mocks.db}));
vi.mock("@/lib/admin-auth", () => ({getAdminActorFromCookies: mocks.auth}));
vi.mock("@/lib/lace/queries", () => ({isLiveData: mocks.live}));
vi.mock("next/navigation", () => ({redirect: () => { throw new Error("redirect"); }}));

const shipped: CustomerOrderRow = {
  id: "one", order_number: "LL-103", status: "shipped", total_cents: 3000, item_count: 1, created_at: "2028-02-01",
};
const question: CustomerInboxRow = {
  id: "one", subject: null, message: "sample", status: "new", created_at: "2028-02-12",
};

describe("customer care", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.live.mockReturnValue(true);
  });
  it("denies anonymous, viewer and demo identities in a connected studio", async () => {
    for (const actor of [null, {id: "demo",role: "owner"}, {id: "a",role: "viewer"}]) {
      mocks.auth.mockResolvedValueOnce(actor);
      await expect(customerAccess()).rejects.toThrow("redirect");
    }
  });
  it("allows staff history, limits follow-ups to owners and keeps demos separate", async () => {
    for (const role of ["owner","staff"]) {
      mocks.auth.mockResolvedValueOnce({id: "a", role});
      await expect(customerAccess()).resolves.toEqual({demo:false, owner:role === "owner", ownerId:role === "owner" ? "a" : null});
    }
    mocks.live.mockReturnValue(false);
    await expect(customerAccess()).resolves.toEqual({demo:true, owner:true, ownerId:null});
    expect(mocks.auth).toHaveBeenCalledTimes(2);
  });
  it("reads only recent reminders for this owner and record, excluding integrations", async () => {
    expect(await careHistory(null, "mock-c-1")).toEqual([]);
    expect(mocks.db).not.toHaveBeenCalled();
    const chain = {
      from:vi.fn().mockReturnThis(), select:vi.fn().mockReturnThis(), eq:vi.fn().mockReturnThis(),
      order:vi.fn().mockReturnThis(), limit:vi.fn().mockResolvedValue({data:[]}),
    };
    mocks.db.mockReturnValue(chain);
    expect(await careHistory("a", "mock-c-1")).toEqual([]);
    expect(chain.eq.mock.calls).toEqual([["owner_id","a"],["source","owner"],["topic","customer"],["details","/admin/customers/mock-c-1"]]);
    expect(chain.limit).toHaveBeenCalledWith(5);
    const rows = sampleTasks("2028-01-01").map(row => ({
      ...row, topic:"customer" as const, details:"/admin/customers/mock-c-1",
    }));
    expect(recentReminders(rows, "mock-c-1")).toEqual(rows.slice(2));
    expect(recentReminders(rows, "mock-c-2")).toEqual([]);
  });
  it("prioritizes the oldest unresolved message and active orders", () => {
    const inbox_messages: CustomerInboxRow[] = [
      question, {...question, status:"drafted", id:"two", created_at:"2028-02-10"},
      {...question, status:"archived"}, {...question, status:"replied"},
    ];
    const orders: CustomerOrderRow[] = [shipped, {...shipped, status:"delivered"}, {...shipped,status:"refunded"}];
    const care = careSummary({orders, inbox_messages});
    expect(care.waiting.map(m => m.id)).toEqual(["two", "one"]);
    expect(care.open).toEqual([shipped]);
    expect(care.reason).toBe("reply");
    expect(careSummary({orders, inbox_messages:[]}).reason).toBe("delivery");
    expect(careSummary({orders:[{...shipped,status:"paid"}], inbox_messages:[]}).reason).toBe("packing");
  });
  it("creates a private task with a fixed reason and an internal record path only", () => {
    for (const id of ["mock-c-1", "b3e7dc11-8c37-49c1-804e-7b1129f85477"]) {
      const task = makeReminder(id,"reply","2028-02-29","request-1");
      const details = "/admin/customers/" + id;
      expect(task).toEqual({title: reasons.reply, details, topic:"customer", dueOn:"2028-02-29", requestId:"request-1"});
      expect(reminderPath({source:"owner", topic:"customer", details})).toBe(details);
      expect(reminderPath({source:"integration", topic:"customer", details})).toBeNull();
      expect(reminderPath({source:"owner", topic:"customer", details:details+"/../../orders"})).toBeNull();
    }
    expect(makeReminder("unknown","reply","2028-02-29","request-1")).toBeNull();
    expect(makeReminder("mock-c-1","constructor","2028-02-29","request-1")).toBeNull();
    expect(makeReminder("mock-c-1","reply","2028-02-30","request-1")).toBeNull();
  });
});
