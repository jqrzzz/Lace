"use client";

import { useSyncExternalStore } from "react";
import { type Edition, readPassport } from "@/lib/traveler";
import { useLocale } from "@/components/LocaleProvider";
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
  const es = useLocale() === "es";
  const { toast } = useToast();
  const saved = usePassport().some((e) => e.slug === edition.slug);

  function toggle() {
    const slugs = new Set(readPassport(snapshot()).map((e) => e.slug));
    if (saved) slugs.delete(edition.slug);
    else slugs.add(edition.slug);
    try {
      localStorage.setItem(storageKey, JSON.stringify([...slugs]));
      window.dispatchEvent(new Event(storageKey));
      const message = es
        ? saved ? `Quitaste ${edition.city} de tu pasaporte.` : `Guardaste ${edition.city} en tu pasaporte.`
        : `${edition.city} ${saved ? "removed from" : "saved to"} your passport.`;
      toast(message, "info");
    } catch {
      toast(es
        ? "Activa el almacenamiento del navegador para guardar diseños en este dispositivo."
        : "Enable browser storage to save designs on this device.", "error");
    }
  }

  const label = es
    ? saved ? "Quitar del pasaporte" : "Guardar en el pasaporte"
    : saved ? "Remove from passport" : "Save to passport";
  const shortLabel = es ? saved ? "Quitar" : "Guardar" : saved ? "Remove" : "Save";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={`${label} · ${edition.city}`}
      title={label}
      className={compact ? "save-stamp" : "studio-button"}
    >
      {compact ? shortLabel : label}
    </button>
  );
}
