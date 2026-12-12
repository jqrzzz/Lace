"use client";

import { useLocale } from "@/components/LocaleProvider";
import { useTheme } from "@/lib/theme";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const es = useLocale() === "es";
  const target = isDark ? "light" : "dark";
  const mode = isDark ? "Modo claro" : "Modo oscuro";
  return (
    <button type="button" onClick={toggleTheme} aria-label={es ? mode : "Switch to " + target + " mode"}>
      {es ? mode : isDark ? "Light mode" : "Dark mode"}
    </button>
  );
}
