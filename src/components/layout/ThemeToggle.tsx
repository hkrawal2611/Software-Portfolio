"use client";

import { Moon, Sun } from "lucide-react";
import { useObsidianTheme } from "@/lib/theme";

export function ThemeToggle() {
  const { theme, toggleTheme } = useObsidianTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="inline-flex items-center justify-center h-7 w-7 rounded border border-hairline bg-surface hover:border-hairline-hover text-ink-muted hover:text-ink transition-colors focus:outline-none"
    >
      {isDark ? (
        <Sun className="w-3.5 h-3.5" aria-hidden="true" />
      ) : (
        <Moon className="w-3.5 h-3.5" aria-hidden="true" />
      )}
    </button>
  );
}

