import { getLang, tr } from "@/lib/i18n";
import "leaflet/dist/leaflet.css";
import { useEffect, useMemo, useState } from "react";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { Crosshair, Minus, Plus } from "lucide-react";
import type { LatLng } from "@/lib/geo";
import { logoUrl, type Network } from "@/data/networks";
import { setMapView } from "@/lib/mapCenter";
import { speedTier, type ChargerView, type SpeedTier } from "@/lib/filters";

const BOLT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/></svg>';
const cache = new Map<string, L.DivIcon>();
function pinIcon(tier: SpeedTier, fav: boolean, nearest: boolean, network: Network | null) {
  const logo = logoUrl(network);
  const key = `${tier}${fav}${nearest}${getLang()}${logo ?? ""}`;
  let icon = cache.get(key);
  if (!icon) {
    const s = nearest ? 56 : 44;
    icon = L.divIcon({
      className: "pin-wrap", iconSize: [s, s], iconAnchor: [s / 2, s / 2],
      html: `<div class="pin pin-t${tier}${nearest ? " pin-nearest" : ""}"><span class="pin-bolts">${tier === 0 ? "?" : BOLT.repeat(tier)}</span>${logo ? `<img class="pin-logo" src="${logo}" alt="" width="20" height="20" draggable="false">` : ""}${fav ? '<span class="pin-heart">♥</span>' : ""}${nearest ? `<span class="pin-label">${tr("ใกล้สุด")}</span>` : ""}</div>`,
    });
    cache.set(key, icon);
  }
  return icon;
}
function clusterIcon(n: number) {
  return L.divIcon({ className: "pin-wrap", iconSize: [44, 44], iconAnchor: [22, 22], html: `<div class="pin-cluster">${n}</div>` });
}
const CELL_PX = 64;
const CLUSTER_BELOW_ZOOM = 13;

/** Only markers inside the view are drawn; when zoomed out they are grouped into count bubbles. */
function Markers({ chargers, nearestId, favorites, onSelect }: { chargers: ChargerView[]; nearestId: string | undefined; favorites: Set<string>; onSelect: (id: string) => void }) {
  const map = useMap();
  const [view, setView] = useState(() => ({ b: map.getBounds(), z: map.getZoom() }));
  const sync = () => { const c = map.getCenter(); setMapView(c.lat, c.lng, map.getZoom()); setView({ b: map.getBounds(), z: map.getZoom() }); };
  useMapEvents({ moveend: sync, zoomend: sync });
  const { singles, clusters } = useMemo(() => {
    const b = view.b.pad(0.25);
    const inView = chargers.filter((c) => b.contains([c.lat, c.lng]));
    if (view.z >= CLUSTER_BELOW_ZOOM) return { singles: inView, clusters: [] as { key: string; lat: number; lng: number; members: ChargerView[] }[] };
    const cells = new Map<string, ChargerView[]>();
    const singles: ChargerView[] = [];
    for (const c of inView) {
      if (c.id === nearestId) { singles.push(c); continue; }
      const p = map.project([c.lat, c.lng], view.z);
      const k = `${Math.floor(p.x / CELL_PX)}:${Math.floor(p.y / CELL_PX)}`;
      const arr = cells.get(k); if (arr) arr.push(c); else cells.set(k, [c]);
    }
    const clusters: { key: string; lat: number; lng: number; members: ChargerView[] }[] = [];
    for (const [key, members] of cells) {
      if (members.length === 1) singles.push(members[0]!);
      else clusters.push({ key, members, lat: members.reduce((a, m) => a + m.lat, 0) / members.length, lng: members.reduce((a, m) => a + m.lng, 0) / members.length });
    }
    return { singles, clusters };
  }, [chargers, view, nearestId, map]);
  return (
    <>
      {clusters.map((k) => (
        <Marker key={`k${k.key}:${k.members.length}`} position={[k.lat, k.lng]} icon={clusterIcon(k.members.length)}
          eventHandlers={{ click: () => map.fitBounds(L.latLngBounds(k.members.map((m) => [m.lat, m.lng] as [number, number])), { padding: [60, 60], maxZoom: 16 }) }} />
      ))}
      {singles.map((c) => (
        <Marker key={c.id} position={[c.lat, c.lng]} icon={pinIcon(speedTier(c.stationKw), favorites.has(c.id), c.id === nearestId, c.network)}
          zIndexOffset={c.id === nearestId ? 1000 : 0} eventHandlers={{ click: () => onSelect(c.id) }} title={c.displayName} />
      ))}
    </>
  );
}

const userIcon = L.divIcon({ className: "pin-wrap", html: '<div class="user-dot"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });
const placeIcon = L.divIcon({ className: "pin-wrap", html: '<div class="place-dot"></div>', iconSize: [14, 14], iconAnchor: [7, 7] });

export interface FlyTarget { lat: number; lng: number; zoom?: number }
interface Props {
  chargers: ChargerView[]; nearestId: string | undefined; favorites: Set<string>; user: LatLng; place: LatLng | null;
  fly: FlyTarget | null; updated: string | null; onSelect: (id: string) => void; onLocate: () => void; controlsBottom: string;
}

export default function MapView({ chargers, nearestId, favorites, user, place, fly, updated, onSelect, onLocate, controlsBottom }: Props) {
  const [map, setMap] = useState<L.Map | null>(null);
  useEffect(() => { if (map && fly) map.flyTo([fly.lat, fly.lng], fly.zoom ?? Math.max(map.getZoom(), 13), { duration: 0.8 }); }, [map, fly]);
  useEffect(() => { map?.attributionControl.setPosition("bottomleft"); }, [map]);
  useEffect(() => {
    if (!map || !updated) return;
    map.attributionControl.addAttribution(updated);
    return () => { map.attributionControl.removeAttribution(updated); };
  }, [map, updated]);
  const btn = "grid size-11 place-items-center rounded-full bg-card text-foreground shadow-md border transition-colors hover:bg-muted";
  return (
    <div className="absolute inset-0" style={{ "--attr-bottom": controlsBottom === "16px" ? "0px" : "calc(" + controlsBottom + " - 20px)" } as React.CSSProperties}>
      <MapContainer ref={setMap} center={[user.lat, user.lng]} zoom={12} zoomControl={false} className="h-full w-full">
        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' maxZoom={19} />
        <Markers chargers={chargers} nearestId={nearestId} favorites={favorites} onSelect={onSelect} />
        {place && <Marker position={[place.lat, place.lng]} icon={placeIcon} interactive={false} />}
        <Marker position={[user.lat, user.lng]} icon={userIcon} interactive={false} zIndexOffset={-100} />
      </MapContainer>
      <div className="absolute right-3 z-[500] flex flex-col gap-2" style={{ bottom: controlsBottom }}>
        <button type="button" className={btn} aria-label={tr("ซูมเข้า")} onClick={() => map?.zoomIn()}><Plus className="size-5" /></button>
        <button type="button" className={btn} aria-label={tr("ซูมออก")} onClick={() => map?.zoomOut()}><Minus className="size-5" /></button>
        <button type="button" className={btn} aria-label={tr("ตำแหน่งของฉัน")} onClick={onLocate}><Crosshair className="size-5 text-user" /></button>
      </div>
    </div>
  );
}
