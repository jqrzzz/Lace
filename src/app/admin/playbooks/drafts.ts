import { getPlaybook } from "@/lib/agent/playbooks";

// The cart playbook is a placeholder until there is a persisted cart
// history. Keep it off the list of prompts Vela can actually prepare.
export function draftFor(id: unknown) {
  if (typeof id !== "string" || id === "abandoned_cart_sweep") return;
  const play = getPlaybook(id);
  if (!play) return;
  return { id, name: play.name, prompt: play.prompt };
}

export function draftHref(id: string) {
  return `/admin/chat?playbook=${encodeURIComponent(id)}`;
}
