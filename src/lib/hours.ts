import { getLang, tr } from "@/lib/i18n";
import type { Hours } from "@/data/chargers";

export function bangkokMinutes(d: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d);
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return h * 60 + m;
}
const toMin = (s: string) => { const [h, m] = s.split(":"); return Number(h ?? 0) * 60 + Number(m ?? 0); };

export function isOpen(hours: Hours, d: Date = new Date()): boolean {
  if ("allDay" in hours) return true;
  const now = bangkokMinutes(d), o = toMin(hours.open), c = toMin(hours.close);
  return o <= c ? now >= o && now < c : now >= o || now < c;
}
export const hoursLabel = (hours: Hours) => ("allDay" in hours ? tr("เปิด 24 ชม.") : `${hours.open}–${hours.close}${getLang() === "th" ? " น." : ""}`);
