import Link from "next/link";
import { Inbox as InboxIcon, Sparkles, ArrowUpRight } from "lucide-react";
import { getInboxPage, INBOX_PAGE_SIZE } from "@/lib/lace/queries";
import { getAdminActorFromCookies } from "@/lib/admin-auth";
import { timeAgo } from "@/lib/format";
import { INBOX_STATUS_DOT } from "@/lib/status-styles";
import EmptyState from "@/components/ui/EmptyState";
import type { InboxStatus } from "@/lib/lace/types";

export const dynamic = "force-dynamic";

// Different from INBOX_STATUS_LABEL in status-styles.ts on purpose:
// the list-strip uses a tight one-word label, while the detail
// page header uses the more conversational "Needs a reply" phrasing.
const LIST_STATUS_LABEL: Record<InboxStatus, string> = {
  new: "New",
  drafted: "Draft saved",
  replied: "Replied",
  archived: "Archived",
};

export default async function InboxPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string; page?: string }>;
}) {
  const params = await searchParams;
  const travelerOnly = params.filter === "traveler";
  const page = /^[1-9]\d{0,6}$/.test(params.page ?? "") ? Number(params.page) : 1;
  const { messages, total, travelerCount, demo } = await getInboxPage(travelerOnly, page);
  const owner = travelerOnly && (demo || (await getAdminActorFromCookies())?.role === "owner");
  const pages = Math.ceil(total / INBOX_PAGE_SIZE);
  const pageHref = (n: number) => `/admin/inbox?${travelerOnly ? "filter=traveler&" : ""}page=${n}`;
  const tab = "px-1 py-3 border-b-2 border-transparent text-sm text-warm-gray hover:text-burgundy aria-[current=page]:border-burgundy aria-[current=page]:text-burgundy aria-[current=page]:font-medium";
  const counts = {
    new: messages.filter((m) => m.status === "new").length,
    drafted: messages.filter((m) => m.status === "drafted").length,
    replied: messages.filter((m) => m.status === "replied").length,
    archived: messages.filter((m) => m.status === "archived").length,
  };

  return (
    <div className="@container wrap-anywhere">
      <div className="mb-4">
        <h1 className="font-heading text-3xl text-charcoal mb-1">Inbox</h1>
        <p className="text-sm text-warm-gray">
          {demo
            ? "Demo inbox. These are sample messages. Connect Supabase to review submissions."
            : "Read messages, save drafts and follow up with contributors."}
        </p>
      </div>

      {travelerOnly && (
        <div className="flex gap-x-5 flex-wrap items-center mb-3 text-sm text-burgundy">
          <Link className="py-2 hover:underline" href="/admin/chat?playbook=traveler_partnership">Draft a church invitation ↗</Link>
          {owner && <Link className="py-2 hover:underline" href="/admin/follow-ups?topic=traveler">Add a Traveler reminder ↗</Link>}
        </div>
      )}
      <nav aria-label="Inbox filters" className="flex gap-5 mb-5 border-b border-border">
        <Link href="/admin/inbox" className={tab} aria-current={!travelerOnly ? "page" : undefined}>
          All messages
        </Link>
        <Link href="/admin/inbox?filter=traveler" className={tab} aria-current={travelerOnly ? "page" : undefined}>
          Traveler ({travelerCount})
        </Link>
      </nav>
      <div className="flex items-center gap-2 mb-6 flex-wrap">
        {pages > 1 && <span className="text-xs text-warm-gray">On this page</span>}
        {(Object.entries(counts) as [InboxStatus, number][]).map(([k, n]) => (
          <span
            key={k}
            className="inline-flex items-center gap-2 bg-white border border-border-light rounded-full px-3 py-1.5 text-xs"
          >
            <span className={`w-2 h-2 rounded-full ${INBOX_STATUS_DOT[k]}`} />
            <span className="text-charcoal">{LIST_STATUS_LABEL[k]}</span>
            <span className="text-warm-gray">{n}</span>
          </span>
        ))}
      </div>

      {messages.length === 0 ? (
        <EmptyState
          icon={InboxIcon}
          title={travelerOnly ? "No Traveler submissions yet" : "Inbox zero"}
          description={travelerOnly
            ? "Church suggestions and travel stories will appear here for private review."
            : "New messages will appear here."}
          tone="warm"
        />
      ) : (
        <div className="space-y-3">
          {messages.map((m) => (
            <Link
              key={m.id}
              href={`/admin/inbox/${encodeURIComponent(m.id)}`}
              className="block bg-white rounded-2xl border border-border-light p-5 hover:border-gold transition-colors"
            >
              <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full ${INBOX_STATUS_DOT[m.status]}`}
                  />
                  <p className="text-sm font-medium text-charcoal truncate">
                    {m.name}
                  </p>
                  <p className="text-xs text-warm-gray truncate">
                    · {m.email}
                  </p>
                </div>
                <div className="flex items-center gap-2 whitespace-nowrap">
                  {m.tags?.includes("church-request") && (
                    <span className="text-xs font-medium text-burgundy">Church · Private</span>
                  )}
                  {m.tags?.includes("traveler") && (
                    <span className="text-xs font-medium text-burgundy">Traveler · Private</span>
                  )}
                  <span className="text-xs text-warm-gray">
                    {timeAgo(m.created_at)}
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-warm-gray" />
                </div>
              </div>
              {m.subject && (
                <p className="text-sm text-warm-gray italic mb-2 truncate">
                  {m.subject}
                </p>
              )}
              <p className="text-sm text-charcoal line-clamp-2 mb-2">
                {m.message}
              </p>
              {m.reply_draft && (
                <div className="flex items-center gap-1.5 text-[11px] text-gold-dark">
                  {!(m.tags?.includes("traveler") || m.tags?.includes("church-request")) && <Sparkles className="w-3 h-3" />}
                  Draft saved — click to review and send.
                </div>
              )}
            </Link>
          ))}
        </div>
      )}
      {pages > 1 && (
        <nav aria-label="Inbox pages" className="mt-6 flex gap-5 text-sm text-burgundy">
          {page > 1 && <Link href={pageHref(page - 1)}>Previous</Link>}
          <span className="text-warm-gray">Page {page} of {pages}</span>
          {page < pages && <Link href={pageHref(page + 1)}>Next</Link>}
        </nav>
      )}
    </div>
  );
}
