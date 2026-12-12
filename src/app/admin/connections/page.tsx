import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, KeyRound } from "lucide-react";
import { getConsoleModel } from "@/lib/agent/model-config";
import { getAdminActorFromCookies } from "@/lib/admin-auth";
import { isLaceDbConfigured } from "@/lib/db";
import { listStudioKeys } from "@/lib/studio/access";
import { studioOrigin } from "@/lib/studio/openapi";
import Connections from "./Connections";

export const dynamic = "force-dynamic";

export default async function ConnectionsPage() {
  const demo = !isLaceDbConfigured();
  const actor = demo ? null : await getAdminActorFromCookies();
  if (!demo && (!actor || actor.role !== "owner" || actor.id === "demo")) redirect("/admin");
  const keys = actor ? await listStudioKeys(actor.id).catch(() => null) : [];
  const model = getConsoleModel();
  return (
    <div className="mx-auto max-w-6xl space-y-5 text-ink wrap-anywhere">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[clamp(2.25rem,4vw,3rem)] leading-none tracking-tight">AI &amp; connections</h1>
          <p className="mt-2 text-sm text-warm-gray">Choose what leaves the studio. You review every suggested follow-up.</p>
        </div>
        <a className="bg-burgundy text-white py-3 px-4 inline-flex gap-2 items-center rounded-xl text-sm" href="#access-keys">
          <KeyRound size={16}/> Manage keys
        </a>
      </header>
      <section className="relative isolate overflow-hidden rounded-2xl bg-linear-to-r from-[#481829] to-[#753248] text-white p-5 sm:px-7">
        <div aria-hidden className="absolute -right-10 -top-16 -z-10 size-72 bg-[url(/brand/rosette.svg)] bg-contain opacity-[.09] brightness-0 invert" />
        <div className="flex flex-wrap gap-x-5 gap-y-3 justify-between items-center">
          <div>
            <span className="inline-flex items-center gap-2 text-xs text-[#f1d4a6]">
              <span className="size-1.5 rounded-full bg-current"/>
              {demo ? "Sample studio" : model.ready ? "Provider configured" : "Quick answers available"}
            </span>
            <h2 className="mt-1 text-3xl tracking-tight">
              {demo || !model.ready ? "Vela · Quick answers" : "Vela · " + (model.provider === "openai" ? "OpenAI" : "Anthropic")}
            </h2>
            <p className="text-sm mt-1 text-[#ffebe4]">
              {demo ? "Explore with sample data. Live keys and external access are off." :
                model.ready ? model.model + " · Free-form chat uses the selected provider." : "Read your queues without a model connection."}
            </p>
          </div>
          <Link href="/admin/chat" className="inline-flex gap-2 items-center py-2.5 px-4 text-sm rounded-xl bg-white/10 border border-white/25 backdrop-blur-sm hover:bg-white/20">
            Ask Vela <ArrowUpRight size={16}/>
          </Link>
        </div>
        <details className="text-xs mt-3 text-[#ffebe4]">
          <summary className="cursor-pointer w-fit py-1 underline underline-offset-4">Manage the chat provider</summary>
          <div className="max-w-3xl space-y-2 mt-2 leading-relaxed">
            <p>Set server environment variables on your host. Choose <code>LACE_AI_PROVIDER=openai</code> with <code>OPENAI_API_KEY</code>, or <code>LACE_AI_PROVIDER=anthropic</code> with <code>ANTHROPIC_API_KEY</code>. Redeploy after changes. An API account is separate from a ChatGPT subscription.</p>
            <p>Chat can send messages, conversation history and relevant store records to that provider. Quick answers stay in the studio. Never put API keys into a prompt. A configured key still needs a test conversation.</p>
          </div>
        </details>
      </section>
      <Connections demo={demo} origin={demo ? null : studioOrigin()} keys={keys} />
    </div>
  );
}
