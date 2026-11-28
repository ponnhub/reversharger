import { useCallback, useEffect, useState } from "react";
import { BANGKOK, type LatLng } from "@/lib/geo";

export type GeoStatus = "locating" | "ok" | "fallback";

export function useGeolocation() {
  const [pos, setPos] = useState<LatLng>(BANGKOK);
  const [status, setStatus] = useState<GeoStatus>("locating");
  const [nonce, setNonce] = useState(0);
  const request = useCallback(() => {
    setStatus("locating");
    const fail = () => { setPos(BANGKOK); setStatus("fallback"); setNonce((n) => n + 1); };
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) return fail();
    navigator.geolocation.getCurrentPosition(
      (p) => { setPos({ lat: p.coords.latitude, lng: p.coords.longitude }); setStatus("ok"); setNonce((n) => n + 1); },
      fail,
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 },
    );
  }, []);
  useEffect(() => { request(); }, [request]);
  return { pos, status, nonce, request };
}
