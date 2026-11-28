import { tr } from "@/lib/i18n";
import { OverflowMenu } from "./OverflowMenu";
import type { DataMeta } from "@/data/chargers";
import { useState } from "react";
import { ArrowDown, ArrowUp, Flag, LocateFixed, MapPin, Search, X, Zap } from "lucide-react";
import { usePlaceSearch } from "@/hooks/usePlaceSearch";
import { formatKm, pathKm, type LatLng } from "@/lib/geo";
import { appleLegs, appleMapsUrl, googleMapsUrl } from "@/lib/routes";
import type { ChargerView } from "@/lib/filters";
import { Button } from "@/components/ui/button";
import { Loader } from "./Loader";

export interface RouteDest { name: string; lat: number; lng: number }
export interface RouteState { stops: string[]; dest: RouteDest | null }

interface Props { origin: LatLng; stops: ChargerView[]; route: RouteState; setRoute: (r: RouteState) => void; onOpenCharger: (id: string) => void; meta: DataMeta | null; carName: string; onOpenCar: () => void }

const open = (url: string) => window.open(url, "_blank", "noopener,noreferrer");

export function RoutePanel({ origin, stops, route, setRoute, onOpenCharger, meta, carName, onOpenCar }: Props) {
  const [q, setQ] = useState("");
  const { places, loading } = usePlaceSearch(route.dest ? "" : q);
  const move = (i: number, d: number) => {
    const s = [...route.stops]; const j = i + d; if (j < 0 || j >= s.length) return;
    [s[i], s[j]] = [s[j]!, s[i]!]; setRoute({ ...route, stops: s });
  };
  const dest = route.dest;
  const pts = stops.map((s) => ({ lat: s.lat, lng: s.lng }));
  const total = dest ? pathKm([origin, ...pts, dest]) : pts.length ? pathKm([origin, ...pts]) : 0;
  const legs = dest ? appleLegs(origin, pts, dest) : [];
  const appleMain = dest ? (pts.length ? legs[0]! : appleMapsUrl(origin, dest)) : "";

  return (
    <div className="absolute inset-0 overflow-y-auto bg-background pt-[calc(env(safe-area-inset-top)+16px)] pb-[calc(env(safe-area-inset-bottom)+84px)]">
      <div className="mx-auto max-w-xl space-y-3 px-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2"><h2 className="text-xl font-bold">{tr("เส้นทาง")}</h2></div>
          <div className="flex items-center gap-1">
            {(stops.length > 0 || dest) && <button type="button" onClick={() => setRoute({ stops: [], dest: null })} className="min-h-11 px-2 text-sm font-medium text-destructive">{tr("ล้างเส้นทาง")}</button>}
            <OverflowMenu carName={carName} onOpenCar={onOpenCar} meta={meta} />
          </div>
        </div>

        <ol className="rounded-2xl border bg-card p-2">
          <li className="flex min-h-12 items-center gap-3 px-2">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-user/15"><LocateFixed className="size-4 text-user" /></span>
            <span className="min-w-0"><span className="block text-xs text-muted-foreground">{tr("จุดเริ่มต้น")}</span><span className="font-medium">{tr("ตำแหน่งของฉัน")}</span></span>
          </li>
          {stops.map((s, i) => (
            <li key={s.id} className="flex min-h-12 items-center gap-1 border-t px-2 py-1">
              <span className="mr-2 grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{i + 1}</span>
              <button type="button" onClick={() => onOpenCharger(s.id)} className="min-w-0 flex-1 text-left">
                <span className="line-clamp-2 font-medium leading-snug">{s.displayName}</span>
                <span className="block text-xs text-muted-foreground">{s.operatorLabel}</span>
              </button>
              <button type="button" aria-label={tr("เลื่อนขึ้น")} disabled={i === 0} onClick={() => move(i, -1)} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-muted disabled:opacity-30"><ArrowUp className="size-4" /></button>
              <button type="button" aria-label={tr("เลื่อนลง")} disabled={i === stops.length - 1} onClick={() => move(i, 1)} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-muted disabled:opacity-30"><ArrowDown className="size-4" /></button>
              <button type="button" aria-label={tr("ลบจุดแวะ")} onClick={() => setRoute({ ...route, stops: route.stops.filter((x) => x !== s.id) })} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-muted"><X className="size-4" /></button>
            </li>
          ))}
          {stops.length === 0 && <li className="flex min-h-12 items-center gap-3 border-t px-2 text-sm text-muted-foreground"><Zap className="ml-2 size-4" />{tr("ยังไม่มีจุดแวะ")}</li>}
          <li className="border-t px-2 py-2">
            <div className="flex items-center gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-foreground"><Flag className="size-4 text-background" /></span>
              {dest ? (
                <>
                  <span className="min-w-0 flex-1"><span className="block text-xs text-muted-foreground">{tr("จุดหมาย")}</span><span className="line-clamp-2 font-medium">{dest.name}</span></span>
                  <button type="button" aria-label={tr("ลบจุดหมาย")} onClick={() => setRoute({ ...route, dest: null })} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-muted"><X className="size-4" /></button>
                </>
              ) : (
                <div className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl border bg-muted px-3">
                  <Search className="size-4 shrink-0 text-muted-foreground" />
                  <input value={q} onChange={(e) => setQ(e.target.value)} aria-label={tr("จุดหมาย")} placeholder={tr("จุดหมาย")} className="min-w-0 flex-1 bg-transparent text-base outline-hidden" />
                </div>
              )}
            </div>
            {!dest && (
              <div className="mt-1 pl-11">
                {loading && !places.length && <Loader size={26} className="py-2" />}
                {places.map((p) => (
                  <button key={p.id} type="button" onClick={() => { setRoute({ ...route, dest: { name: p.name, lat: p.lat, lng: p.lng } }); setQ(""); }} className="flex min-h-11 w-full items-center gap-2 rounded-xl px-2 text-left hover:bg-muted">
                    <MapPin className="size-4 shrink-0 text-muted-foreground" /><span className="min-w-0"><span className="line-clamp-1 text-sm font-medium">{p.name}</span><span className="line-clamp-1 text-xs text-muted-foreground">{p.detail}</span></span>
                  </button>
                ))}
                {stops.length > 0 && !q && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {stops.map((s) => (
                      <button key={s.id} type="button" onClick={() => setRoute({ stops: route.stops.filter((x) => x !== s.id), dest: { name: s.displayName, lat: s.lat, lng: s.lng } })} className="min-h-9 max-w-full rounded-full border px-3 text-left text-xs font-medium hover:bg-muted">
                        <span className="line-clamp-1">{s.displayName}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </li>
        </ol>

        <div className="flex items-center justify-between rounded-2xl border bg-card px-4 py-3">
          <span className="text-sm text-muted-foreground">{tr("ระยะทางโดยประมาณ")}</span>
          <span className="font-bold text-primary-deep">{total ? `~${formatKm(total)}` : "–"}</span>
        </div>

        <div className="space-y-2">
          <Button className="h-12 w-full rounded-xl text-base" disabled={!dest} onClick={() => dest && open(googleMapsUrl(origin, dest, pts))}>{tr("เปิดใน Google Maps")}</Button>
          <Button variant="outline" className="h-12 w-full rounded-xl text-base" disabled={!dest} onClick={() => appleMain && open(appleMain)}>{tr("เปิดใน Apple Maps")}</Button>
          {dest && pts.length > 0 && (
            <>
              <p className="text-center text-xs text-muted-foreground">{tr("Apple Maps เปิดได้ทีละช่วง")}</p>
              <div className="flex flex-wrap justify-center gap-1.5">
                {legs.map((u, i) => <button key={i} type="button" onClick={() => open(u)} className="min-h-10 rounded-full border bg-card px-3 text-sm font-medium hover:bg-muted">{tr("ช่วงที่")} {i + 1}</button>)}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
