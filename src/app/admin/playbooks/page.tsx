import { BookOpen } from "lucide-react";
import { playbooksByCategory } from "@/lib/agent/playbooks";
import PlaybookRunButton from "./PlaybookRunButton";
import { draftFor } from "./drafts";

const CATEGORY_LABELS: Record<string, string> = {
  ops: "Operations",
  customers: "Customer care",
  marketing: "Marketing",
  editorial: "Editorial",
  mission: "Mission",
};

export default function PlaybooksPage() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="font-heading text-3xl text-charcoal mb-1">Playbooks</h1>
        <p className="text-sm leading-relaxed text-warm-gray max-w-2xl">
          Choose a starting point for your next conversation with Vela.
          You can edit the prompt in chat before you send it.
        </p>
      </div>

      <div className="space-y-10">
        {Object.entries(playbooksByCategory()).map(([cat, plays]) => (
          <section key={cat}>
            <h2 className="text-xs uppercase tracking-[0.18em] text-warm-gray mb-3">
              {CATEGORY_LABELS[cat] ?? cat}
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              {plays.map((p) => (
                <article
                  key={p.id}
                  className="bg-white rounded-2xl border border-border p-5 flex flex-col items-start"
                >
                  <h3 className="font-heading text-xl text-charcoal flex items-center gap-2 mb-2">
                    <BookOpen className="shrink-0 text-gold-dark" size={17} />
                    {p.name}
                  </h3>
                  <p className="text-sm text-warm-gray mb-5 leading-relaxed flex-1">
                    {p.description}
                  </p>
                  {draftFor(p.id) ? (
                    <PlaybookRunButton id={p.id} name={p.name} />
                  ) : (
                    <p className="text-sm text-warm-gray">Unavailable until the store tracks abandoned carts.</p>
                  )}
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
