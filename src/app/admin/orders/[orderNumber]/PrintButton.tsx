"use client";

import { Printer } from "lucide-react";

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="flex items-center justify-center gap-2 w-full min-h-11 text-sm font-medium border border-burgundy/30 text-burgundy bg-ivory hover:bg-blush/20 rounded-xl"
    >
      <Printer size={16} /> Print packing slip
    </button>
  );
}
