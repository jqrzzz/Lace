"use client";

import Link from "next/link";
import { Boxes, Truck, Calculator, ShoppingCart, BookOpenCheck } from "lucide-react";
import { useAdminActor } from "./AdminContext";

const links = [
  ["shipping", "Pack orders", Truck],
  ["inventory", "Check stock", Boxes],
  ["purchasing", "Buy stock", ShoppingCart],
  ["margins", "Plan prices", Calculator],
  ["books", "Open books", BookOpenCheck],
] as const;

export default function OperationsLinks() {
  const { actor } = useAdminActor();
  return (
    <nav aria-label="Daily operations" className="flex flex-wrap gap-1 rounded-2xl border border-border p-1.5 bg-paper">
      {links.slice(0, actor?.role === "owner" ? links.length : 2).map(([path, label, Icon]) => (
        <Link href={"/admin/" + path} key={path}
          className="flex flex-1 items-center justify-center gap-2 min-w-32 p-2.5 text-[13px] text-burgundy font-medium rounded-xl transition-colors hover:bg-burgundy/10">
          <Icon size={16} />{label}
        </Link>
      ))}
    </nav>
  );
}
