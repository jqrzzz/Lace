"use client";

import Link from "next/link";
import { ArrowUpRight, Boxes, Truck, Calculator, ShoppingCart, BookOpenCheck, Sparkles } from "lucide-react";
import { useAdminActor } from "./AdminContext";
import { useReceivedUnits } from "./useDemoReceipts";

const links = [
  ["shipping", "Pack orders", Truck],
  ["inventory", "Check stock", Boxes],
  ["purchasing", "Buy stock", ShoppingCart],
  ["margins", "Plan prices", Calculator],
  ["books", "Open books", BookOpenCheck],
] as const;

type Props = {
  demo: boolean;
  toShip?: number;
  visibleHold: boolean;
  approvals?: number;
  messages?: number;
  stock?: { sku: string; stock: number; threshold: number }[];
};

function firstStep({ visibleHold, toShip, approvals, messages }: Props, alerts?: number) {
  if (visibleHold) return ["Check the stock hold before packing the oldest orders.", "inventory"];
  if (toShip) return [toShip === 1 ? "One order is waiting to ship." : `Start with the oldest of ${toShip} orders waiting to ship.`, "shipping"];
  if (approvals) return ["Review the pending proposals before making changes.", "approvals"];
  if (alerts) return ["Compare low stock with incoming deliveries before buying more.", "replenishment"];
  if (messages) return ["Check the latest messages for time-sensitive requests.", "inbox"];
  if ([toShip, approvals, messages, alerts].includes(undefined)) return ["Some counts are missing. Check the available queues.", "chat"];
  return ["The main queues are clear. Review the weekly sales comparison.", "chat?quick=sales"];
}

export default function OperationsLinks(props: Props) {
  const { actor } = useAdminActor();
  const received = useReceivedUnits(props.demo);
  const alerts = props.stock?.filter(v => v.stock + received(v.sku) <= v.threshold).length;
  const [step, path] = firstStep(props, alerts);
  const owner = actor?.role === "owner";
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-paper">
      <div className="flex justify-between gap-x-4 gap-y-2 flex-wrap items-center bg-linear-to-r from-[#4b1b2c] to-[#753348] text-white px-5 py-4">
        <div className="min-w-0 flex-1 basis-72">
          <span className="flex gap-2 items-center text-xs text-[#f5d9a9] mb-1"><Sparkles size={14}/> Vela’s first pick</span>
          <Link className="text-[15px] hover:underline underline-offset-4" href={"/admin/" + path}>
            {step} <ArrowUpRight size={15} className="inline"/>
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px]">
          <Link className="py-2 hover:underline" href="/admin/replenishment">Plan a restock</Link>
          {owner && <>
            <Link className="py-2 hover:underline" href="/admin/follow-ups">My follow-ups</Link>
            <Link className="px-3 py-2.5 rounded-xl border border-white/25 bg-white/10 hover:bg-white/20" href="/admin/connections">Prepare a brief</Link>
          </>}
        </div>
      </div>
      <nav aria-label="Daily operations" className="flex flex-wrap gap-1 p-1.5">
        {links.slice(0, owner ? links.length : 2).map(([path, label, Icon]) => (
          <Link href={"/admin/" + path} key={path}
            className="flex flex-1 items-center justify-center gap-2 min-w-32 p-2.5 text-[13px] text-burgundy font-medium rounded-xl transition-colors hover:bg-burgundy/10">
            <Icon size={16} />{label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
