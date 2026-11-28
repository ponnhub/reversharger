import { BrandBadge } from "./BrandBadge";
import { tr } from "@/lib/i18n";
import { SpeedBolts } from "./SpeedBolts";
import { speedTier } from "@/lib/filters";
import { Navigation, Plus, Check, Zap } from "lucide-react";
import type { ConnectorType } from "@/data/chargers";
import { formatKm } from "@/lib/geo";
import type { ChargerView } from "@/lib/filters";
import { ConnectorBadges, FavButton, OpenPill } from "./ChargerBits";
import { Button } from "@/components/ui/button";

interface Props { c: ChargerView; nearest?: boolean; fav: boolean; onFav: () => void; onOpen: () => void; compat: Set<ConnectorType> | null }

export function ChargerCard({ c, nearest, fav, onFav, onOpen, compat }: Props) {
  return (
    <div role="button" tabIndex={0} onClick={onOpen} onKeyDown={(e) => e.key === "Enter" && onOpen()}
      className="rounded-2xl border bg-card p-3 text-left shadow-xs transition-shadow hover:shadow-md">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><BrandBadge network={c.network} size={18} />{c.operatorLabel}</span>
            {nearest && <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">{tr("ใกล้สุด")}</span>}
          </div>
          <h3 className="mt-0.5 line-clamp-2 font-semibold leading-snug">{c.displayName}</h3>
        </div>
        <FavButton fav={fav} onToggle={onFav} className="-mr-1 -mt-1" />
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="font-semibold text-primary-deep">{formatKm(c.distance)}</span>
        <span className="inline-flex items-center gap-0.5"><SpeedBolts tier={speedTier(c.stationKw)} />{c.maxKw !== null ? `${c.maxKw} kW` : tr("ไม่ทราบกำลังไฟ")}</span>
        {c.fee !== null && <span className="text-muted-foreground">{c.fee ? tr("มีค่าบริการ") : tr("ฟรี")}</span>}
        <OpenPill open={c.open} />
      </div>
      <div className="mt-2"><ConnectorBadges c={c} compat={compat} /></div>
    </div>
  );
}

interface NearestProps { c: ChargerView; inRoute: boolean; onOpen: () => void; onNavigate: () => void; onToggleRoute: () => void }
export function NearestCard({ c, inRoute, onOpen, onNavigate, onToggleRoute }: NearestProps) {
  return (
    <div role="button" tabIndex={0} onClick={onOpen} onKeyDown={(e) => e.key === "Enter" && onOpen()} className="rounded-2xl border bg-card p-3 shadow-lg">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">{tr("ใกล้สุด")}</span>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><BrandBadge network={c.network} size={18} />{c.operatorLabel}</span>
          </div>
          <h3 className="mt-1 line-clamp-1 font-semibold">{c.displayName}</h3>
        </div>
        <div className="text-right">
          <div className="font-bold text-primary-deep">{formatKm(c.distance)}</div>
          <div className="flex items-center justify-end gap-1 text-xs text-muted-foreground"><SpeedBolts tier={speedTier(c.stationKw)} />{c.maxKw !== null ? `${c.maxKw} kW` : tr("ไม่ทราบกำลังไฟ")}</div>
        </div>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Button className="h-11 rounded-xl" onClick={(e) => { e.stopPropagation(); onNavigate(); }}><Navigation className="size-4" />{tr("นำทาง")}</Button>
        <Button variant="secondary" className="h-11 rounded-xl" onClick={(e) => { e.stopPropagation(); onToggleRoute(); }}>
          {inRoute ? <><Check className="size-4" />{tr("ในเส้นทาง")}</> : <><Plus className="size-4" />{tr("เพิ่มในเส้นทาง")}</>}
        </Button>
      </div>
    </div>
  );
}
