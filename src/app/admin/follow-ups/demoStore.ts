import type { FollowUp } from "@/lib/studio/follow-ups-shared";

const storageKey = "lace:follow-ups:demo:v1";
let memory: string | undefined;
export function subscribe(refresh: () => void) {
  window.addEventListener(storageKey, refresh);
  return () => window.removeEventListener(storageKey, refresh);
}
export function snapshot() {
  if (memory !== undefined) return memory;
  try { return sessionStorage.getItem(storageKey); } catch { return null; }
}
export function saveSample(rows: FollowUp[] | null) {
  memory = rows ? JSON.stringify(rows) : "";
  try {
    if (rows) sessionStorage.setItem(storageKey, memory);
    else sessionStorage.removeItem(storageKey);
  } catch { /* The example still works in memory. */ }
  window.dispatchEvent(new Event(storageKey));
}
