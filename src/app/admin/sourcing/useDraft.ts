"use client";

import { useSyncExternalStore } from "react";
import { collections, parseDraft, type Collection, type Trial } from "@/lib/lace/sourcing";
import { useAdminActor } from "../AdminContext";

const prefix = "lace:sourcing:v1:";
const empty = () => null;

export function clearDrafts(owner: string) {
  try {
    for (const group of collections) sessionStorage.removeItem(prefix + owner + ":" + group);
    window.dispatchEvent(new Event(prefix));
  } catch { /* Signing out must still work with storage disabled. */ }
}

function listen(refresh: () => void) {
  window.addEventListener(prefix, refresh);
  return () => window.removeEventListener(prefix, refresh);
}

// Keep trial rates out of URLs, server logs, and shared persistent storage.
// The only write to a cost card is via the existing owner-confirmed Margins form.
export function useDraft(collection?: Collection) {
  const { actor } = useAdminActor();
  const key = actor?.role === "owner" && collection ? prefix + actor.id + ":" + collection : null;
  const raw = useSyncExternalStore(listen, () => {
    try { return key && sessionStorage.getItem(key); } catch { return null; }
  }, empty);
  return {
    draft: collection && parseDraft(collection, raw),
    store(value: Trial | null) {
      if (!key) return false;
      try {
        if (value) sessionStorage.setItem(key, JSON.stringify(value));
        else sessionStorage.removeItem(key);
        window.dispatchEvent(new Event(prefix));
        return true;
      } catch { return false; }
    },
  };
}
