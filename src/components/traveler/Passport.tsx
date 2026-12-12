"use client";

import { useSyncExternalStore } from "react";
import { Heart } from "lucide-react";
import { type Edition, readPassport } from "@/lib/traveler";
import { useToast } from "@/components/ui/Toast";

const storageKey = "lace-traveler-passport";
function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(storageKey, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(storageKey, notify);
  };
}

function snapshot() {
  try {
    return localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}

export function usePassport() {
  return readPassport(useSyncExternalStore(subscribe, snapshot, () => null));
}

export function SaveButton({ edition, compact = false }: { edition: Edition; compact?: boolean }) {
  const { toast } = useToast();
  const saved = usePassport().some((e) => e.slug === edition.slug);

  function toggle() {
    const slugs = new Set(readPassport(snapshot()).map((e) => e.slug));
    if (saved) slugs.delete(edition.slug);
    else slugs.add(edition.slug);
    try {
      localStorage.setItem(storageKey, JSON.stringify([...slugs]));
      window.dispatchEvent(new Event(storageKey));
      toast(`${edition.city} ${saved ? "removed from" : "saved to"} your passport.`, "info");
    } catch {
      toast("Enable browser storage to save designs on this device.", "error");
    }
  }

  const label = saved ? "Remove from passport" : "Save to passport";
  return (
    <button
      onClick={toggle}
      aria-pressed={saved}
      aria-label={`${label} · ${edition.city}`}
      title={label}
      className={compact ? "save-heart" : "studio-button"}
    >
      <Heart size={18} strokeWidth={1.5} fill={saved ? "currentColor" : "none"} aria-hidden />
      {!compact && label}
    </button>
  );
}
