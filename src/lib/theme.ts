import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark" | "system";
const KEY = "chargeNearMe:v1:theme";
const COLORS = { light: "#10b981", dark: "#0f1a16" };
let theme: Theme = "system";
let loaded = false;
const subs = new Set<() => void>();

const systemDark = () => typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
export const resolveTheme = (t: Theme): "light" | "dark" => (t === "system" ? (systemDark() ? "dark" : "light") : t);

function apply() {
  if (typeof document === "undefined") return;
  const r = resolveTheme(theme);
  document.documentElement.classList.toggle("dark", r === "dark");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", COLORS[r]);
}
function ensure() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { const v = localStorage.getItem(KEY); if (v === "light" || v === "dark" || v === "system") theme = v; } catch { /* ignore */ }
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { if (theme === "system") { apply(); subs.forEach((f) => f()); } });
  apply();
}

export const getTheme = (): Theme => { ensure(); return theme; };
export function setTheme(t: Theme) {
  ensure();
  theme = t;
  try { localStorage.setItem(KEY, t); } catch { /* ignore */ }
  apply();
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
/** Current choice plus what it resolves to right now (follows the OS live when "system"). */
export function useTheme(): { theme: Theme; resolved: "light" | "dark" } {
  const theme = useSyncExternalStore(subscribe, getTheme, () => "system" as Theme);
  const resolved = useSyncExternalStore(subscribe, () => resolveTheme(getTheme()), () => "light" as const);
  return { theme, resolved };
}

/** Inline script for <head>: sets the class before first paint so there is no flash of the wrong theme. */
export const THEME_BOOT_SCRIPT = `try{var t=localStorage.getItem("${KEY}");var d=t==="dark"||((t!=="light")&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(d){document.documentElement.classList.add("dark");var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content","${COLORS.dark}")}}catch(e){}`;
