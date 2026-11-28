import { tr } from "@/lib/i18n";
import type { Charger, Connector, ConnectorType, Operator, Payment } from "@/data/chargers";
import { haversineKm, type LatLng } from "./geo";
import { isOpen } from "./hours";
import { EN } from "./i18n-en";

export interface Filters {
  /** null = follow the selected car */
  connectors: ConnectorType[] | null;
  minKw: number; operators: Operator[]; payments: Payment[]; openNow: boolean; favOnly: boolean;
}
export const DEFAULT_FILTERS: Filters = { connectors: null, minKw: 0, operators: [], payments: [], openNow: false, favOnly: false };
export const KW_STEPS = [7, 22, 50, 120, 150];

export interface ChargerView extends Charger { search: string; stationKw: number; distance: number; compatible: Connector[]; maxKw: number; open: boolean }

export function toView(c: Charger, compat: Set<ConnectorType> | null, ref: LatLng, now: Date): ChargerView {
  const compatible = c.connectors.filter((k) => !compat || compat.has(k.type));
  return { ...c, name: tr(c.name), address: tr(c.address), notes: tr(c.notes), stationKw: Math.max(...c.connectors.map((k) => k.kw)), search: `${c.name} ${EN[c.name] ?? ""} ${c.address} ${EN[c.address] ?? ""} ${c.operator}`.toLowerCase(), distance: haversineKm(ref, c), compatible, maxKw: Math.max(0, ...compatible.map((k) => k.kw)), open: isOpen(c.hours, now) };
}

export function effectiveConnectors(f: Filters, compat: Set<ConnectorType> | null): ConnectorType[] {
  return f.connectors ?? (compat ? [...compat] : []);
}

export function applyFilters(views: ChargerView[], f: Filters, compat: Set<ConnectorType> | null, favorites: Set<string>): ChargerView[] {
  const conns = effectiveConnectors(f, compat);
  return views
    .filter((c) => {
      if (!c.compatible.length) return false;
      const usable = conns.length ? c.compatible.filter((k) => conns.includes(k.type)) : c.compatible;
      if (!usable.length) return false;
      if (f.minKw && Math.max(...usable.map((k) => k.kw)) < f.minKw) return false;
      if (f.operators.length && !f.operators.includes(c.operator)) return false;
      if (f.payments.length && !c.payments.some((p) => f.payments.includes(p))) return false;
      if (f.openNow && !c.open) return false;
      if (f.favOnly && !favorites.has(c.id)) return false;
      return true;
    })
    .sort((a, b) => a.distance - b.distance);
}

export function filterCount(f: Filters): number {
  return [f.connectors !== null, f.minKw > 0, f.operators.length > 0, f.payments.length > 0, f.openNow, f.favOnly].filter(Boolean).length;
}
export const tierOf = (kw: number) => (kw <= 22 ? "ac" : kw < 120 ? "dc" : "hpc");
export const priceLabel = (c: Charger) => `~฿${c.pricePerKwh}${c.priceMax ? `–${c.priceMax}` : ""}/kWh`;
/** 1 = AC slow (up to 22 kW), 2 = DC fast (under 150 kW), 3 = DC ultra (150 kW and up); based on the station max kW */
export type SpeedTier = 1 | 2 | 3;
export const speedTier = (kw: number): SpeedTier => (kw <= 22 ? 1 : kw < 150 ? 2 : 3);
export const TIER_NAME: Record<SpeedTier, string> = { 1: "AC ช้า", 2: "DC เร็ว", 3: "DC เร็วพิเศษ" };
export const TIER_RANGE: Record<SpeedTier, string> = { 1: "≤22 kW", 2: "<150 kW", 3: "≥150 kW" };
