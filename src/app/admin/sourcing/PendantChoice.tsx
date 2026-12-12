import Pendant from "@/components/traveler/Pendant";
import { pendantFinishes, pendantPairings, type PendantFinish } from "@/lib/lace/sourcing";

export default function PendantChoice({ finish, choose }: {
  finish?: PendantFinish;
  choose: (value: PendantFinish) => void;
}) {
  return (
    <div className="grid gap-2">
      <div className="flex items-center gap-3">
        {finish && <Pendant finish={finish} className="size-14 shrink-0" />}
        <label className="flex-1 min-w-0 text-[13px] font-medium">
          Pendant finish
          <select value={finish ?? ""} onChange={e => choose(e.target.value as PendantFinish)}
            className="block w-full rounded-lg border border-border bg-paper text-base text-ink px-2 h-11">
            {!finish && <option value="" disabled>Earlier trim</option>}
            {Object.entries(pendantFinishes).map(([key, value]) => <option key={key} value={key}>{value}</option>)}
          </select>
        </label>
      </div>
      <p className="text-[13px] leading-relaxed text-warm-gray">
        {finish ? <><strong>{pendantPairings[finish]} lace.</strong> Proposed 19 mm engraved rosette, stitched flush through two eyelets on the reinforced hem. Confirm lot price for this finish separately.</>
          : "This older run has no pendant finish. Keep its original trim or choose a finish and revise the lot price and quantity before saving."}
      </p>
    </div>
  );
}
