import { getLang, tr } from "@/lib/i18n";

export type Hours = { allDay: true } | { open: string; close: string } | { raw: string } | null;

export function bangkokMinutes(d: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return h * 60 + m;
}
const toMin = (s: string) => { const [h, m] = s.split(":"); return Number(h ?? 0) * 60 + Number(m ?? 0); };

/** Reads the OSM opening_hours tag. Only "24/7" and one plain daily range are understood; anything else is kept as text. */
export function parseHours(raw: string | null): Hours {
  if (!raw) return null;
  const t = raw.trim();
  if (t === "24/7") return { allDay: true };
  const m = /^(?:Mo-Su\s+)?(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})$/.exec(t);
  if (m) return { open: m[1]!.padStart(5, "0"), close: m[2]!.padStart(5, "0") };
  return { raw: t };
}

/** null = unknown */
export function isOpen(hours: Hours, d: Date = new Date()): boolean | null {
  if (!hours || "raw" in hours) return null;
  if ("allDay" in hours) return true;
  const now = bangkokMinutes(d), o = toMin(hours.open), c = toMin(hours.close);
  return o <= c ? now >= o && now < c : now >= o || now < c;
}
export function hoursLabel(hours: Hours): string {
  if (!hours) return tr("ไม่ระบุ");
  if ("raw" in hours) return hours.raw;
  if ("allDay" in hours) return tr("เปิด 24 ชม.");
  return `${hours.open}–${hours.close}${getLang() === "th" ? " น." : ""}`;
}
