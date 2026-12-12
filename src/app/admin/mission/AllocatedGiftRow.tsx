"use client";

import { useState } from "react";
import { Loader2, PackageCheck } from "lucide-react";
import useGiftUpdate from "./useGiftUpdate";

const action = "inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-700 text-white text-sm rounded-xl hover:bg-emerald-800 disabled:opacity-60 transition-colors";

export default function AllocatedGiftRow({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const [story, setStory] = useState("");
  const { pending, done, save, error } = useGiftUpdate(id);

  if (done) {
    return <p role="status" className="mt-3 text-sm text-emerald-700">Delivery recorded.</p>;
  }

  return (
    <div className="mt-3">
      {!open ? (
        <button onClick={() => setOpen(true)} aria-expanded={false} className={action}>
          <PackageCheck className="size-4" />
          Mark delivered
        </button>
      ) : (
        <div>
          <label className="text-sm text-warm-gray">
            Delivery story (optional)
            <textarea
              value={story}
              onChange={(e) => setStory(e.target.value)}
              disabled={pending}
              rows={3}
              placeholder="Leave out names and private details."
              className="mt-2 w-full px-3 py-2 border border-border rounded-lg text-sm text-charcoal focus:border-burgundy mb-2"
            />
          </label>
          <div className="flex items-center gap-2">
            <button
              onClick={() => save("mark-delivered", { story: story.trim() || undefined })}
              disabled={pending}
              className={action}
            >
              {pending && <Loader2 className="size-4 animate-spin" />}
              Confirm delivery
            </button>
            <button
              onClick={() => setOpen(false)}
              disabled={pending}
              className="px-4 py-2.5 text-sm text-warm-gray hover:text-charcoal"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-red-700 mt-2">{error}</p>}
    </div>
  );
}
