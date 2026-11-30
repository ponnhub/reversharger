import { tr } from "@/lib/i18n";
import { VEHICLE_CHIP_IN_HEADER } from "@/lib/flags";
import { OverflowMenu } from "./OverflowMenu";
import type { DataMeta } from "@/data/chargers";
import { useMemo, useState } from "react";
import { ArrowLeft, Car, Clock, MapPin, Search, SlidersHorizontal, X, Zap } from "lucide-react";
import { usePlaceSearch, type Place } from "@/hooks/usePlaceSearch";
import type { ChargerView } from "@/lib/filters";
import { formatKm } from "@/lib/geo";
import { Loader } from "./Loader";

interface Props {
  chargers: ChargerView[]; recents: string[]; setRecents: (r: string[]) => void;
  onPickCharger: (c: ChargerView) => void; onPickPlace: (p: Place) => void;
  filterCount: number; onOpenFilters: () => void; carName: string; onOpenCar: () => void;
  placeName: string | null; onClearPlace: () => void; meta: DataMeta | null;
}

export function SearchBar(p: Props) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const { places, loading } = usePlaceSearch(open ? q : "");
  const local = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return p.chargers.filter((c) => c.search.includes(s)).slice(0, 8);
  }, [q, p.chargers]);
  const remember = (term: string) => {
    const t = term.trim(); if (!t) return;
    p.setRecents([t, ...p.recents.filter((r) => r !== t)].slice(0, 6));
  };
  const close = () => { setOpen(false); setQ(""); };

  return (
    <>
      {open && <div className="fixed inset-0 z-[590] bg-foreground/20" onClick={close} />}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[600] px-3 pt-[calc(env(safe-area-inset-top)+12px)]">
        <div className="pointer-events-auto mx-auto max-w-xl">
          <div className="flex h-12 items-center gap-1 rounded-full border bg-card pl-1 pr-1 shadow-lg">
            {open
              ? <button type="button" aria-label={tr("ปิดการค้นหา")} onClick={close} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-muted"><ArrowLeft className="size-5" /></button>
              : <span className="grid size-10 shrink-0 place-items-center"><Search className="size-5 text-muted-foreground" /></span>}
            <input value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setOpen(true)} aria-label={tr("ค้นหา")}
              onKeyDown={(e) => { if (e.key === "Enter") remember(q); }}
              placeholder={tr("ค้นหาจุดชาร์จหรือสถานที่")} className="h-full min-w-0 flex-1 bg-transparent text-base outline-hidden placeholder:text-muted-foreground" />
            {q && <button type="button" aria-label={tr("ล้างคำค้นหา")} onClick={() => setQ("")} className="grid size-10 shrink-0 place-items-center rounded-full hover:bg-muted"><X className="size-4" /></button>}
            <button type="button" aria-label={tr("ตัวกรอง")} onClick={p.onOpenFilters} className="relative grid size-10 shrink-0 place-items-center rounded-full hover:bg-muted">
              <SlidersHorizontal className="size-5" />
              {p.filterCount > 0 && <span className="absolute right-0.5 top-0.5 grid size-4.5 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">{p.filterCount}</span>}
            </button>
            {!open && <OverflowMenu carName={p.carName} onOpenCar={p.onOpenCar} meta={p.meta} />}
          </div>

          {open ? (
            <div className="mt-2 max-h-[65dvh] overflow-y-auto rounded-2xl border bg-card p-2 shadow-lg">
              {!q.trim() ? (
                p.recents.length ? (
                  <section>
                    <div className="flex items-center justify-between px-2 py-1.5">
                      <h4 className="text-sm font-semibold text-muted-foreground">{tr("ค้นหาล่าสุด")}</h4>
                      <button type="button" onClick={() => p.setRecents([])} className="min-h-11 px-2 text-sm font-medium text-primary-deep">{tr("ล้างทั้งหมด")}</button>
                    </div>
                    {p.recents.map((r) => (
                      <div key={r} className="flex items-center">
                        <button type="button" onClick={() => setQ(r)} className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-xl px-2 text-left hover:bg-muted">
                          <Clock className="size-4 shrink-0 text-muted-foreground" /><span className="truncate">{r}</span>
                        </button>
                        <button type="button" aria-label={`${tr("ลบ")} ${r}`} onClick={() => p.setRecents(p.recents.filter((x) => x !== r))} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-muted"><X className="size-4 text-muted-foreground" /></button>
                      </div>
                    ))}
                  </section>
                ) : <p className="px-3 py-4 text-center text-sm text-muted-foreground">{tr("ยังไม่มีการค้นหา")}</p>
              ) : (
                <>
                  <section>
                    <h4 className="px-2 py-1.5 text-sm font-semibold text-muted-foreground">{tr("จุดชาร์จ")}</h4>
                    {local.length ? local.map((c) => (
                      <button key={c.id} type="button" onClick={() => { remember(q); close(); p.onPickCharger(c); }} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left hover:bg-muted">
                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary"><Zap className="size-4 fill-primary text-primary" /></span>
                        <span className="min-w-0 flex-1"><span className="line-clamp-1 font-medium">{c.displayName}</span><span className="line-clamp-1 text-xs text-muted-foreground">{[c.operatorLabel, c.address].filter(Boolean).join(" · ")}</span></span>
                        <span className="shrink-0 text-xs text-muted-foreground">{formatKm(c.distance)}</span>
                      </button>
                    )) : <p className="px-2 pb-2 text-sm text-muted-foreground">{tr("ไม่พบจุดชาร์จ")}</p>}
                  </section>
                  {(loading || places.length > 0) && (
                    <section className="mt-1 border-t pt-1">
                      <h4 className="px-2 py-1.5 text-sm font-semibold text-muted-foreground">{tr("สถานที่")}</h4>
                      {loading && !places.length ? <Loader size={28} className="py-3" /> : places.map((pl) => (
                        <button key={pl.id} type="button" onClick={() => { remember(q); close(); p.onPickPlace(pl); }} className="flex min-h-12 w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left hover:bg-muted">
                          <MapPin className="size-5 shrink-0 text-muted-foreground" />
                          <span className="min-w-0 flex-1"><span className="line-clamp-1 font-medium">{pl.name}</span><span className="line-clamp-1 text-xs text-muted-foreground">{pl.detail}</span></span>
                        </button>
                      ))}
                    </section>
                  )}
                </>
              )}
            </div>
          ) : (
            (p.placeName || VEHICLE_CHIP_IN_HEADER) && (
              <div className="mt-2 flex items-start justify-between gap-2">
                {p.placeName ? (
                  <span className="inline-flex max-w-[60vw] items-center gap-1 rounded-full bg-foreground pl-3 text-sm text-background shadow-md">
                    <span className="truncate">{tr("ใกล้")} {p.placeName}</span>
                    <button type="button" aria-label={tr("กลับไปตำแหน่งของฉัน")} onClick={p.onClearPlace} className="grid size-9 shrink-0 place-items-center rounded-full"><X className="size-4" /></button>
                  </span>
                ) : <span />}
                {VEHICLE_CHIP_IN_HEADER && (
                  <button type="button" onClick={p.onOpenCar} aria-label={tr("เลือกรถ")} className="inline-flex h-9 max-w-[40vw] shrink-0 items-center gap-1.5 rounded-full border bg-card px-3 text-sm font-medium shadow-md">
                    <Car className="size-4 shrink-0 text-primary" /><span className="truncate">{p.carName}</span>
                  </button>
                )}
              </div>
            )
          )}
        </div>
      </div>
    </>
  );
}
