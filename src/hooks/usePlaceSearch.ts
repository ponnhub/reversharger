import { useEffect, useState } from "react";
import { getLang } from "@/lib/i18n";

export interface Place { id: string; name: string; detail: string; lat: number; lng: number }

export function usePlaceSearch(query: string) {
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) { setPlaces([]); setLoading(false); return; }
    const ctrl = new AbortController();
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&countrycodes=th&accept-language=${getLang()}&limit=5&q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        if (!res.ok) throw new Error();
        const data = (await res.json()) as { place_id: number; display_name: string; lat: string; lon: string }[];
        setPlaces(data.map((d) => {
          const [name, ...rest] = d.display_name.split(",");
          return { id: String(d.place_id), name: (name ?? "").trim(), detail: rest.slice(0, 2).join(",").trim(), lat: Number(d.lat), lng: Number(d.lon) };
        }));
      } catch { if (!ctrl.signal.aborted) setPlaces([]); }
      finally { if (!ctrl.signal.aborted) setLoading(false); }
    }, 500);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [query]);
  return { places, loading };
}
