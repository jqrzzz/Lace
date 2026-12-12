"use client";

import { createContext, useContext } from "react";
import type { Locale } from "@/lib/i18n";

const Language = createContext<Locale>("en");

export function LocaleProvider({ lang, children }: { lang: Locale; children: React.ReactNode }) {
  return <Language.Provider value={lang}>{children}</Language.Provider>;
}

export function useLocale() {
  return useContext(Language);
}
