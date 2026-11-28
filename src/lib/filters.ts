import { tr } from "@/lib/i18n";
import type { Charger, Connector, ConnectorType, Payment } from "@/data/chargers";
import { haversineKm, type LatLng } from "./geo";
import { isOpen, parseHours, type Hours } from "./hours";
import { getLang } from "./i18n";
import { networkOf, type Network } from "@/data/networks";

export interface Filters {
  /** null = follow the selected car */
  connectors: ConnectorType[] | null;
  minKw: number; networks: string[]; payments: Payment[]; openNow: boolean; favOnly: boolean;
}
export const DEFAULT_FILTERS: Filters = { connectors: null, minKw: 0, networks: [], payments: [], openNow: false, favOnly: false };
export const KW_STEPS = [7, 22, 50, 120, 150];

export interface ChargerView extends Charger {
  displayName: string; operatorLabel: string; network: Network | null; search: string; parsedHours: Hours;
  /** highest kW among the station's connectors; null = unknown */
  stationKw: number | null;
  distance: number; compatible: Connector[]; maxKw: number | null; open: boolean | null;
  /** connectors unknown, or at least one fits the car */
  usable: boolean;
}

export function toView(c: Charger, compat: Set<ConnectorType> | null, ref: LatLng, now: Date): ChargerView {
  const compatible = c.connectors.filter((k) => !compat || compat.has(k.type));
  const kws = (list: Connector[]) => list.map((k) => k.kw).filter((k): k is number => k !== null);
  const all = [...kws(c.connectors), ...(c.maxKw !== null ? [c.maxKw] : [])], fit = [...kws(compatible), ...(!c.connectors.length && c.maxKw !== null ? [c.maxKw] : [])];
  const en = getLang() === "en";
  const name = en ? c.nameEn ?? c.name : c.nameTh ?? c.name;
  const parsedHours = parseHours(c.hours);
  const network = networkOf(c);
  return {
    ...c, displayName: name ?? (c.operator ? `${c.operator} ${tr("สถานีชาร์จ").toLowerCase()}` : tr("สถานีชาร์จ")), operatorLabel: c.operator ?? tr("ไม่ระบุผู้ให้บริการ"), network, parsedHours,
    stationKw: all.length ? Math.max(...all) : null,
    search: `${c.name ?? ""} ${c.nameEn ?? ""} ${c.nameTh ?? ""} ${c.address ?? ""} ${c.operator ?? ""} ${network?.name ?? ""}`.toLowerCase(),
    distance: haversineKm(ref, c), compatible, maxKw: fit.length ? Math.max(...fit) : null,
    open: isOpen(parsedHours, now), usable: !c.connectors.length || compatible.length > 0,
  };
}

export function effectiveConnectors(f: Filters, compat: Set<ConnectorType> | null): ConnectorType[] {
  return f.connectors ?? (compat ? [...compat] : []);
}

export function applyFilters(views: ChargerView[], f: Filters, compat: Set<ConnectorType> | null, favorites: Set<string>): ChargerView[] {
  const conns = effectiveConnectors(f, compat);
  return views
    .filter((c) => {
      if (!c.usable) return false;
      if (c.connectors.length) {
        const usable = conns.length ? c.compatible.filter((k) => conns.includes(k.type)) : c.compatible;
        if (!usable.length) return false;
        if (f.minKw) { const ks = usable.map((k) => k.kw).filter((k): k is number => k !== null); if (!ks.length || Math.max(...ks) < f.minKw) return false; }
      } else if (f.connectors?.length || (f.minKw && (c.maxKw ?? 0) < f.minKw)) return false; // unknown connectors can't match an explicit choice
      if (f.networks.length && !(c.network && f.networks.includes(c.network.id))) return false;
      if (f.payments.length && !c.payments.some((p) => f.payments.includes(p))) return false;
      if (f.openNow && c.open !== true) return false;
      if (f.favOnly && !favorites.has(c.id)) return false;
      return true;
    })
    .sort((a, b) => a.distance - b.distance);
}

export function filterCount(f: Filters): number {
  return [f.connectors !== null, f.minKw > 0, f.networks.length > 0, f.payments.length > 0, f.openNow, f.favOnly].filter(Boolean).length;
}
/** 0 = unknown, 1 = AC slow (up to 22 kW), 2 = DC fast (under 150 kW), 3 = DC ultra (150 kW and up); from the station's highest known kW */
export type SpeedTier = 0 | 1 | 2 | 3;
export const speedTier = (kw: number | null): SpeedTier => (kw === null ? 0 : kw <= 22 ? 1 : kw < 150 ? 2 : 3);
export const TIER_NAME: Record<SpeedTier, string> = { 0: "ความเร็วไม่ระบุ", 1: "AC ช้า", 2: "DC เร็ว", 3: "DC เร็วพิเศษ" };
export const TIER_RANGE: Record<SpeedTier, string> = { 0: "?", 1: "≤22 kW", 2: "<150 kW", 3: "≥150 kW" };
