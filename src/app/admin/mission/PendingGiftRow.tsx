"use client";

import { useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import type { MissionRecipientSummary } from "@/lib/lace/types";
import useGiftUpdate from "./useGiftUpdate";

type Props = {
  id: string;
  recipients: Pick<MissionRecipientSummary, "id" | "community" | "city" | "country">[];
};

export default function PendingGiftRow({ id, recipients }: Props) {
  const [recipientId, setRecipientId] = useState("");
  const { pending, done, save, error } = useGiftUpdate(id);
  const picked = recipients.find((r) => r.id === recipientId);

  if (done) {
    return <p role="status" className="mt-3 text-sm text-emerald-700">Assigned to {picked?.community}.</p>;
  }

  return (
    <div className="mt-3">
      <div className="flex flex-col sm:flex-row gap-2">
        <select
          aria-label="Recipient community"
          value={recipientId}
          onChange={(e) => setRecipientId(e.target.value)}
          disabled={pending || recipients.length === 0}
          className="min-w-0 flex-1 px-3 py-2.5 border border-border rounded-xl text-sm text-charcoal bg-white focus:border-burgundy"
        >
          <option value="">{recipients.length ? "Choose a community" : "No active communities"}</option>
          {recipients.map((r) => (
            <option key={r.id} value={r.id}>
              {r.community} · {r.city}, {r.country}
            </option>
          ))}
        </select>
        <button
          onClick={() => picked && save("assign", { recipient_id: picked.id })}
          disabled={pending || !picked}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-burgundy text-white text-sm rounded-xl hover:bg-burgundy/90 disabled:opacity-60 transition-colors"
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}
          Assign gift
        </button>
      </div>
      {error && <p role="alert" className="text-xs text-red-700 mt-2">{error}</p>}
    </div>
  );
}
