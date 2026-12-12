import { redirect } from "next/navigation";
import { readProduction } from "@/lib/lace/production-data";
import Production from "./Production";

export const dynamic = "force-dynamic";

export default async function ProductionPage() {
  const data = await readProduction().catch(() => false as const);
  if (data === null) redirect("/admin");
  if (!data) return (
    <section className="p-6 border border-border rounded-2xl bg-paper">
      <h1 className="text-3xl">Production</h1>
      <p className="mt-3">Couldn’t load all production records. Check the connection and migration 0021, then reload.</p>
    </section>
  );
  return <Production {...data} />;
}
