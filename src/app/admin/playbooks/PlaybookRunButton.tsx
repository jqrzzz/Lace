import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { draftHref } from "./drafts";

// Following this link only opens a draft. The user edits and sends it in chat.
export default function PlaybookRunButton({ id, name }: { id: string; name: string }) {
  return (
    <Link
      href={draftHref(id)}
      className="inline-flex items-center gap-3 px-4 py-3 bg-burgundy text-white rounded-lg text-sm font-medium hover:bg-burgundy/90"
      aria-label={`Review ${name} in chat`}
    >
      Review in chat <ArrowRight size={15} />
    </Link>
  );
}
