import Link from "next/link";
import { redirect } from "next/navigation";
import { isLaceDbConfigured } from "@/lib/db";
import { readFollowUps } from "@/lib/studio/follow-ups";
import { isTopic } from "@/lib/studio/follow-ups-shared";
import { sampleTasks } from "@/lib/studio/follow-ups-demo";
import FollowUps from "./FollowUps";

export const dynamic = "force-dynamic";

export default async function FollowUpsPage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  const today = new Date().toISOString().slice(0, 10);
  const demo = !isLaceDbConfigured();
  const rows = demo ? sampleTasks(today) : await readFollowUps().catch(() => undefined);
  if (rows === null) redirect("/admin");
  if (!rows) return (
    <section className="rounded-2xl border border-border bg-paper p-6 text-ink">
      <h1 className="text-3xl">Follow-ups unavailable</h1>
      <p className="mt-2 text-sm text-warm-gray">Couldn’t load the complete queue. Check the connection and studio migrations.</p>
      <Link href="/admin/follow-ups" className="inline-block text-sm text-burgundy underline mt-4">Try again</Link>
    </section>
  );
  const { topic } = await searchParams;
  return <FollowUps key={topic} demo={demo} initial={rows} today={today} start={isTopic(topic) ? topic : undefined} />;
}
