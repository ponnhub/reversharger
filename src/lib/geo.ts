import { tr } from "@/lib/i18n";
export interface LatLng { lat: number; lng: number }
export const BANGKOK: LatLng = { lat: 13.7563, lng: 100.5018 };

export function haversineKm(a: LatLng, b: LatLng): number {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export const formatKm = (km: number) => `${km.toFixed(1)} ${tr("กม.")}`;
export function pathKm(points: LatLng[]): number {
  let t = 0;
  for (let i = 1; i < points.length; i++) t += haversineKm(points[i - 1]!, points[i]!);
  return t;
}
