import type { LatLng } from "./geo";

const ll = (p: LatLng) => `${p.lat.toFixed(6)},${p.lng.toFixed(6)}`;

export function googleMapsUrl(origin: LatLng, dest: LatLng, waypoints: LatLng[] = []): string {
  let url = `https://www.google.com/maps/dir/?api=1&origin=${ll(origin)}&destination=${ll(dest)}`;
  const wp = waypoints.slice(0, 9);
  if (wp.length) url += `&waypoints=${wp.map(ll).join("%7C")}`;
  return `${url}&travelmode=driving`;
}
export const googleNavigateUrl = (dest: LatLng) => `https://www.google.com/maps/dir/?api=1&destination=${ll(dest)}&travelmode=driving`;
export const appleMapsUrl = (from: LatLng, to: LatLng) => `https://maps.apple.com/?saddr=${ll(from)}&daddr=${ll(to)}&dirflg=d`;

/** Apple Maps opens one leg at a time: [origin→stop1, stop1→stop2, …, lastStop→dest]. */
export function appleLegs(origin: LatLng, stops: LatLng[], dest: LatLng): string[] {
  const pts = [origin, ...stops, dest];
  const legs: string[] = [];
  for (let i = 1; i < pts.length; i++) legs.push(appleMapsUrl(pts[i - 1]!, pts[i]!));
  return legs;
}

/** Station fields needed to find its place card in a maps app */
export interface PlaceQuery { name: string | null; nameEn: string | null; nameTh: string | null; operator: string | null; lat: number; lng: number }

// "EV Station", "Charging station", "Car charging" … name the kind of place, not the place
const GENERIC_NAME = /^(ev|car|electric)?\s*(vehicle\s*)?(charging|charger|charge)?\s*(station|point)?$/i;

/** Search text for a station: its real name; the operator is added (or used alone) when the name is missing or generic */
export function placeSearchText(c: PlaceQuery): string {
  const name = (c.name ?? c.nameEn ?? c.nameTh ?? "").trim();
  const op = c.operator?.trim() ?? "";
  if (name && !GENERIC_NAME.test(name)) return name;
  if (op) return name && !name.toLowerCase().includes(op.toLowerCase()) ? `${op} ${name}` : op;
  return name;
}

/** Google Maps search near the station's coordinates, so Maps shows its own place card for that name */
export function googleShowUrl(c: PlaceQuery): string {
  const q = placeSearchText(c);
  const at = `${c.lat.toFixed(6)},${c.lng.toFixed(6)}`;
  return q ? `https://www.google.com/maps/search/${encodeURIComponent(q)}/@${at},17z` : `https://www.google.com/maps/search/?api=1&query=${at}`;
}
export function appleShowUrl(c: PlaceQuery): string {
  const q = placeSearchText(c);
  return `https://maps.apple.com/?${q ? `q=${encodeURIComponent(q)}&` : ""}ll=${c.lat.toFixed(6)},${c.lng.toFixed(6)}`;
}
