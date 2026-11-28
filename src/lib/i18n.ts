import { useSyncExternalStore } from "react";
import { EN } from "./i18n-en";

export type Lang = "en" | "th";
const KEY = "chargeNearMe:v1:lang";
let lang: Lang = "en";
const subs = new Set<() => void>();

function load() {
  try { const v = localStorage.getItem(KEY); if (v === "th" || v === "en") lang = v; } catch { /* ignore */ }
}
let loaded = false;
function ensure() { if (!loaded && typeof window !== "undefined") { loaded = true; load(); } }

export const getLang = (): Lang => { ensure(); return lang; };
export function setLang(l: Lang) {
  lang = l; loaded = true;
  try { localStorage.setItem(KEY, l); } catch { /* ignore */ }
  if (typeof document !== "undefined") document.documentElement.lang = l;
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
/** Subscribes the calling component to language changes. */
export const useLang = (): Lang => useSyncExternalStore(subscribe, getLang, () => "en");

/** Thai source string -> English when the UI is in English. */
export function tr(th: string): string {
  return getLang() === "en" ? (EN[th] ?? th) : th;
}
