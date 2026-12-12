import { isLaceDbConfigured } from "@/lib/db";
import { getOperationsBrief } from "@/lib/lace/operations-brief";
import { getRestockPlan } from "@/lib/lace/replenishment-data";
import { getSalesReport, getWorkCounts } from "@/lib/lace/overview";
import { salesTotals, validateDays, type SalesDay } from "@/lib/lace/sales-report";
import type { ReportName } from "./catalog";
import { contributions, type Scenario } from "./contribution";
import { marginInputs, workflow } from "./insights";
import { reportSchemas, scenarioInputs } from "./report-schemas";

export { REPORTS, type ReportName } from "./catalog";

function period(days: SalesDay[]) {
  const { orders, cents } = salesTotals(days);
  return { from: days[0].day, through: days[days.length - 1].day, ordersPlaced: orders, salesCents: cents };
}

async function operations(demo: boolean) {
  const [brief, counts] = await Promise.all([
    getOperationsBrief({ allowDemo: demo }),
    getWorkCounts().catch(() => null),
  ]);
  const { shipping, giving, stock } = brief;
  if (!shipping && !giving && !stock && !counts) throw new Error("No operational counts available.");
  return {
    demo: brief.demo, asOf: brief.asOf, giving,
    stock: stock && { low: stock.low, outOfStock: stock.outOfStock },
    shipping: shipping && {
      awaitingShipment: shipping.count, oldestChecked: shipping.oldest.length,
      needReviewInSample: shipping.oldest.filter(row => row.issues.length > 0).length,
    },
    work: counts && {
      newMessages: counts.messages, pendingApprovals: counts.approvals, travelerSubmissions: counts.traveler,
    },
  };
}

async function sales(demo: boolean) {
  const days = validateDays(await getSalesReport());
  const previous = period(days.slice(0, 7));
  const current = period(days.slice(7));
  return {
    demo, asOf: new Date().toISOString(), currency: "USD", previous, current,
    salesChangeCents: current.salesCents - previous.salesCents, includesPartialDay: !demo,
  };
}

// Only the owner's explicit, on-screen preview can opt into sample reports.
export async function readStudioReport(name: ReportName, { allowDemo = false, scenario = {} }: {
  allowDemo?: boolean; scenario?: Scenario;
} = {}) {
  const demo = !isLaceDbConfigured();
  if (demo && !allowDemo) throw new Error("A live store is required.");
  const payload = name === "operations_brief" ? await operations(demo)
    : name === "sales_snapshot" ? await sales(demo)
    : name === "restock_plan" ? await getRestockPlan({ allowDemo: demo })
    : name === "workflow_snapshot" ? { demo, asOf: new Date().toISOString(), ...await workflow(demo) }
    : name === "margin_scenarios" ? { demo, asOf: new Date().toISOString(),
      ...contributions(await marginInputs(demo), scenarioInputs.parse(scenario)) } : null;
  const result = reportSchemas[name].safeParse(payload);
  if (!result.success || result.data.demo !== demo) throw new Error("Could not verify the requested report.");
  return result.data;
}
