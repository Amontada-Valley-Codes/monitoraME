"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Theme = "light" | "dark" | "system";
export type AccentTheme = "blue" | "violet" | "teal" | "pink" | "orange" | "indigo" | "mint" | "bronze" | "graphite";
type ThemeContextValue = {
  theme: Theme;
  resolvedTheme: "light" | "dark";
  accent: AccentTheme;
  setTheme: (theme: Theme) => void;
  setAccent: (accent: AccentTheme) => void;
};
const ThemeContext = createContext<ThemeContextValue | null>(null);
const ACCENTS = new Set<AccentTheme>(["blue", "violet", "teal", "pink", "orange", "indigo", "mint", "bronze", "graphite"]);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof window === "undefined") return "system";
    try {
      const stored = localStorage.getItem("theme");
      return stored === "light" || stored === "dark" || stored === "system" ? stored : "system";
    } catch { return "system"; }
  });
  const [systemTheme, setSystemTheme] = useState<"light" | "dark">(() => typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const [accent, setAccentState] = useState<AccentTheme>(() => {
    if (typeof window === "undefined") return "blue";
    try {
      const stored = localStorage.getItem("accent-theme") as AccentTheme | null;
      return stored && ACCENTS.has(stored) ? stored : "blue";
    } catch { return "blue"; }
  });
  const setTheme = useCallback((nextTheme: Theme) => {
    setThemeState(nextTheme);
    try { localStorage.setItem("theme", nextTheme); } catch { /* Storage can be disabled. */ }
  }, []);
  const setAccent = useCallback((nextAccent: AccentTheme) => {
    setAccentState(nextAccent);
    try { localStorage.setItem("accent-theme", nextAccent); } catch { /* Storage can be disabled. */ }
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const updateSystemTheme = () => setSystemTheme(media.matches ? "dark" : "light");
    updateSystemTheme();
    media.addEventListener("change", updateSystemTheme);
    return () => media.removeEventListener("change", updateSystemTheme);
  }, []);

  const resolvedTheme = theme === "system" ? systemTheme : theme;
  useEffect(() => {
    document.documentElement.classList.toggle("dark", resolvedTheme === "dark");
    document.documentElement.style.colorScheme = resolvedTheme;
  }, [resolvedTheme]);
  useEffect(() => {
    document.documentElement.dataset.accent = accent;
  }, [accent]);

  const value = useMemo(() => ({ theme, resolvedTheme, accent, setTheme, setAccent }), [theme, resolvedTheme, accent, setTheme, setAccent]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme deve ser usado dentro de ThemeProvider.");
  return context;
}
