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
