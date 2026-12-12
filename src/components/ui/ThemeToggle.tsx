"use client";

import { useTheme } from "@/lib/theme";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const target = isDark ? "light" : "dark";
  return (
    <button type="button" onClick={toggleTheme} aria-label={"Switch to " + target + " mode"}>
      {isDark ? "Light mode" : "Dark mode"}
    </button>
  );
}
