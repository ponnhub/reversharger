import { tr, useLang } from "@/lib/i18n";
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { toast } from "sonner";
import { loadChargers, type Charger, type ChargerData } from "@/data/chargers";
import { compatibleSet, DEFAULT_CAR_ID, findCar } from "@/data/cars";
import { useGeolocation } from "@/hooks/useGeolocation";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import type { Place } from "@/hooks/usePlaceSearch";
import { networkById, networkOf } from "@/data/networks";
import { applyFilters, DEFAULT_FILTERS, filterCount, toView, type ChargerView, type Filters } from "@/lib/filters";
import { haversineKm } from "@/lib/geo";
import { googleNavigateUrl } from "@/lib/routes";
import type { FlyTarget } from "./MapView";
import { BottomNav, type Tab } from "./BottomNav";
import { CarPicker } from "./CarPicker";
import { ChargerDetail } from "./ChargerDetail";
import { NearestCard } from "./ChargerCard";
import { FilterSheet } from "./FilterSheet";
import { ListView } from "./ListView";
import { Loader } from "./Loader";
import { formatUpdated } from "./DataSource";
import { Button } from "@/components/ui/button";
import { RoutePanel, type RouteState } from "./RoutePanel";
import { SearchBar } from "./SearchBar";
import { Splash } from "./Splash";

const MapView = lazy(() => import("./MapView"));
const MAX_STOPS = 8;
const NAV_H = "calc(env(safe-area-inset-bottom) + 64px)";

export function ChargerApp() {
  const lang = useLang();
  const geo = useGeolocation();
  const [carId, setCarId] = useLocalStorage("car", DEFAULT_CAR_ID);
  const [favList, setFavList] = useLocalStorage<string[]>("favorites", []);
  const [recents, setRecents] = useLocalStorage<string[]>("recent", []);
  const [filters, setFilters] = useLocalStorage<Filters>("filters3", DEFAULT_FILTERS);
  const [route, setRoute] = useLocalStorage<RouteState>("route", { stops: [], dest: null });

  const [tab, setTab] = useState<Tab>("map");
  const [place, setPlace] = useState<Place | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [carOpen, setCarOpen] = useState(false);
  const [fly, setFly] = useState<FlyTarget | null>(null);

  const [data, setData] = useState<ChargerData | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setLoadError(false);
    loadChargers().then((d) => live && setData(d)).catch(() => live && setLoadError(true));
    return () => { live = false; };
  }, [attempt]);
  const stations: Charger[] = data?.stations ?? [];
  const networks = useMemo(() => {
    const n = new Map<string, number>();
    for (const s of stations) { const k = networkOf(s); if (k) n.set(k.id, (n.get(k.id) ?? 0) + 1); }
    return [...n].sort((a, b) => b[1] - a[1]).map(([id, count]) => ({ network: networkById(id)!, count }));
  }, [stations]);

  const car = findCar(carId);
  const compat = useMemo(() => compatibleSet(car), [car]);
  const favorites = useMemo(() => new Set(favList), [favList]);
  const ref = place ?? geo.pos;

  const views = useMemo(() => { const now = new Date(); return stations.map((c) => toView(c, compat, ref, now)); }, [stations, compat, ref, lang]);
  const visible = useMemo(() => applyFilters(views, filters, compat, favorites), [views, filters, compat, favorites]);
  const nearest = visible[0];
  const byId = useMemo(() => new Map(views.map((v) => [v.id, v])), [views]);
  const selected = selectedId ? byId.get(selectedId) ?? null : null;
  const stops = route.stops.map((id) => byId.get(id)).filter((v): v is ChargerView => !!v);

  useEffect(() => {
    if (!geo.nonce) return;
    if (geo.status === "fallback") setTimeout(() => toast(tr("ใช้ตำแหน่งกรุงเทพฯ แทน")), 1700);
    if (!place) setFly({ ...geo.pos, zoom: 12 });
  }, [geo.nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleFav = (id: string) => setFavList((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  const toggleRoute = useCallback((id: string) => {
    setRoute((r) => {
      if (r.stops.includes(id)) return { ...r, stops: r.stops.filter((x) => x !== id) };
      if (r.stops.length >= MAX_STOPS) { toast(tr("เพิ่มได้สูงสุด 8 จุด")); return r; }
      return { ...r, stops: [...r.stops, id] };
    });
  }, [setRoute]);
  const navigate = (c: ChargerView) => window.open(googleNavigateUrl(c), "_blank", "noopener,noreferrer");
  const openCharger = (id: string) => setSelectedId(id);
  const resetFilters = () => setFilters(DEFAULT_FILTERS);
  const pickCar = (id: string) => { setCarId(id); setFilters((f) => ({ ...f, connectors: null })); };

  const cardBottom = `calc(${NAV_H} + 12px)`;
  const locating = geo.status === "locating";

  return (
    <div className="fixed inset-0 overflow-hidden bg-background">
      <Splash />
      <div className="absolute inset-x-0 top-0" style={{ bottom: NAV_H }}>
        <div className={tab === "map" ? "absolute inset-0" : "invisible absolute inset-0"}>
        <ClientOnly fallback={<div className="grid h-full place-items-center"><Loader /></div>}>
          <Suspense fallback={<div className="grid h-full place-items-center"><Loader /></div>}>
            <MapView chargers={visible} nearestId={nearest?.id} favorites={favorites} user={geo.pos} place={place} fly={fly} updated={data ? `${(data.meta.credits ?? []).join(", ")}${data.meta.credits?.length ? " · " : ""}${tr("อัปเดต")} ${formatUpdated(data.meta.generated, lang)}` : null}
              onSelect={openCharger} onLocate={() => { setPlace(null); geo.request(); }}
              controlsBottom={tab === "map" && nearest ? "168px" : "16px"} />
          </Suspense>
        </ClientOnly>
        </div>

        {tab === "map" && loadError && (
          <div className="absolute inset-x-0 top-1/3 z-[550] flex justify-center px-6">
            <div className="flex flex-col items-center gap-3 rounded-2xl bg-card px-5 py-4 text-center shadow-lg">
              <p className="font-semibold">{tr("โหลดข้อมูลไม่สำเร็จ")}</p>
              <Button variant="secondary" className="h-11 rounded-xl" onClick={() => setAttempt((n) => n + 1)}>{tr("ลองอีกครั้ง")}</Button>
            </div>
          </div>
        )}

        {tab === "map" && locating && (
          <div className="pointer-events-none absolute inset-x-0 top-1/3 z-[550] flex justify-center">
            <div className="rounded-2xl bg-card/95 px-5 py-4 shadow-lg"><Loader label={tr("กำลังหาตำแหน่ง")} /></div>
          </div>
        )}

        {tab === "list" && <ListView total={stations.length} hiddenByCar={car.any ? 0 : views.filter((v) => !v.usable).length} carName={car.name} onShowAll={() => pickCar("other")} hasPlace={!!place} meta={data?.meta ?? null} items={visible} loading={locating || (!data && !loadError)} favorites={favorites} onFav={toggleFav} onOpen={openCharger} compat={compat} onReset={resetFilters} />}
        {tab === "route" && <RoutePanel meta={data?.meta ?? null} carName={car.any ? tr("ทุกหัวชาร์จ") : car.name} onOpenCar={() => setCarOpen(true)} origin={geo.pos} stops={stops} route={route} setRoute={setRoute} onOpenCharger={openCharger} />}
      </div>

      {tab !== "route" && (
        <SearchBar chargers={views.filter((v) => v.usable)} recents={recents} setRecents={setRecents}
          onPickCharger={(c) => { setTab("map"); setFly({ lat: c.lat, lng: c.lng, zoom: 15 }); openCharger(c.id); }}
          onPickPlace={(p) => { setPlace(p); setFly({ lat: p.lat, lng: p.lng, zoom: 13 }); }}
          filterCount={filterCount(filters)} onOpenFilters={() => setFilterOpen(true)}
          carName={car.any ? tr("ทุกหัวชาร์จ") : car.name} onOpenCar={() => setCarOpen(true)}
          meta={data?.meta ?? null} placeName={place?.name ?? null} onClearPlace={() => { setPlace(null); setFly({ ...geo.pos, zoom: 12 }); }} />
      )}

      {tab === "map" && nearest && (
        <div className="absolute inset-x-0 z-[600] px-3" style={{ bottom: cardBottom }}>
          <div className="mx-auto max-w-xl">
            <NearestCard c={nearest} inRoute={route.stops.includes(nearest.id)} onOpen={() => openCharger(nearest.id)} onNavigate={() => navigate(nearest)} onToggleRoute={() => toggleRoute(nearest.id)} />
          </div>
        </div>
      )}

      <BottomNav tab={tab} setTab={setTab} routeCount={route.stops.length} />

      <FilterSheet open={filterOpen} onOpenChange={setFilterOpen} filters={filters} setFilters={setFilters} compat={compat} networks={networks} onReset={resetFilters} resultCount={visible.length} />
      <CarPicker open={carOpen} onOpenChange={setCarOpen} carId={carId} onPick={pickCar} />
      <ChargerDetail c={selected} distanceFromUser={selected ? haversineKm(geo.pos, selected) : 0} onClose={() => setSelectedId(null)} compat={compat}
        fav={selected ? favorites.has(selected.id) : false} onFav={() => selected && toggleFav(selected.id)}
        inRoute={selected ? route.stops.includes(selected.id) : false} onToggleRoute={() => selected && toggleRoute(selected.id)}
        onNavigate={() => selected && navigate(selected)} />
    </div>
  );
}
