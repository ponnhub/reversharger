import { getLang, tr } from "@/lib/i18n";
import "leaflet/dist/leaflet.css";
import { useEffect, useState } from "react";
import L from "leaflet";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import { Crosshair, Minus, Plus } from "lucide-react";
import type { LatLng } from "@/lib/geo";
import { speedTier, type ChargerView, type SpeedTier } from "@/lib/filters";

const BOLT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/></svg>';
const cache = new Map<string, L.DivIcon>();
function pinIcon(tier: SpeedTier, fav: boolean, nearest: boolean) {
  const key = `${tier}${fav}${nearest}${getLang()}`;
  let icon = cache.get(key);
  if (!icon) {
    const s = nearest ? 56 : 44;
    icon = L.divIcon({
      className: "pin-wrap", iconSize: [s, s], iconAnchor: [s / 2, s / 2],
      html: `<div class="pin pin-t${tier}${nearest ? " pin-nearest" : ""}"><span class="pin-bolts">${BOLT.repeat(tier)}</span>${fav ? '<span class="pin-heart">♥</span>' : ""}${nearest ? `<span class="pin-label">${tr("ใกล้สุด")}</span>` : ""}</div>`,
    });
    cache.set(key, icon);
  }
  return icon;
}
const userIcon = L.divIcon({ className: "pin-wrap", html: '<div class="user-dot"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });
const placeIcon = L.divIcon({ className: "pin-wrap", html: '<div class="place-dot"></div>', iconSize: [14, 14], iconAnchor: [7, 7] });

export interface FlyTarget { lat: number; lng: number; zoom?: number }
interface Props {
  chargers: ChargerView[]; nearestId: string | undefined; favorites: Set<string>; user: LatLng; place: LatLng | null;
  fly: FlyTarget | null; onSelect: (id: string) => void; onLocate: () => void; controlsBottom: string;
}

export default function MapView({ chargers, nearestId, favorites, user, place, fly, onSelect, onLocate, controlsBottom }: Props) {
  const [map, setMap] = useState<L.Map | null>(null);
  useEffect(() => { if (map && fly) map.flyTo([fly.lat, fly.lng], fly.zoom ?? Math.max(map.getZoom(), 13), { duration: 0.8 }); }, [map, fly]);
  const btn = "grid size-11 place-items-center rounded-full bg-card text-foreground shadow-md border transition-colors hover:bg-muted";
  return (
    <div className="absolute inset-0">
      <MapContainer ref={setMap} center={[user.lat, user.lng]} zoom={12} zoomControl={false} className="h-full w-full">
        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' maxZoom={19} />
        {chargers.map((c) => (
          <Marker key={c.id} position={[c.lat, c.lng]} icon={pinIcon(speedTier(c.stationKw), favorites.has(c.id), c.id === nearestId)}
            zIndexOffset={c.id === nearestId ? 1000 : 0} eventHandlers={{ click: () => onSelect(c.id) }} title={c.name} />
        ))}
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
