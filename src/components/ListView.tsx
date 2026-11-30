import { VEHICLE_CHIP_IN_HEADER } from "@/lib/flags";
import { tr } from "@/lib/i18n";
import { SearchX } from "lucide-react";
import type { ConnectorType } from "@/data/chargers";
import type { ChargerView } from "@/lib/filters";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ChargerCard } from "./ChargerCard";
import type { DataMeta } from "@/data/chargers";

interface Props { total: number; hiddenByCar: number; carName: string; onShowAll: () => void; hasPlace: boolean; meta: DataMeta | null; items: ChargerView[]; loading: boolean; favorites: Set<string>; onFav: (id: string) => void; onOpen: (id: string) => void; compat: Set<ConnectorType> | null; onReset: () => void }

export function ListView({ total, hiddenByCar, carName, onShowAll, hasPlace, items, loading, favorites, onFav, onOpen, compat, onReset }: Props) {
  return (
    <div className={`absolute inset-0 overflow-y-auto bg-background pb-[calc(env(safe-area-inset-bottom)+80px)] ${hasPlace || VEHICLE_CHIP_IN_HEADER ? "pt-[calc(env(safe-area-inset-top)+116px)]" : "pt-[calc(env(safe-area-inset-top)+80px)]"}`}>
      <div className="mx-auto max-w-xl px-3">
        <div className="mb-2 px-1">
          <h2 className="font-semibold">{tr("จุดชาร์จ")} {loading ? "" : items.length < total ? tr("{n} จาก {total}").replace("{n}", String(items.length)).replace("{total}", String(total)) : items.length}</h2>
          {!loading && hiddenByCar > 0 && (
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
              <span>{hiddenByCar} {tr("จุดไม่รองรับ")} {carName}</span>
              <button type="button" onClick={onShowAll} className="min-h-11 font-medium text-primary-deep underline-offset-2 hover:underline">{tr("แสดงทั้งหมด")}</button>
            </p>
          )}
        </div>
        {loading ? (
          <div className="space-y-2">{[0, 1, 2, 3].map((i) => <div key={i} className="space-y-2 rounded-2xl border bg-card p-3"><Skeleton className="h-3 w-20" /><Skeleton className="h-5 w-3/4" /><Skeleton className="h-4 w-1/2" /></div>)}</div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-secondary"><SearchX className="size-8 text-primary" /></span>
            <p className="font-semibold">{tr("ไม่พบจุดชาร์จ")}</p>
            <Button variant="secondary" className="h-11 rounded-xl" onClick={onReset}>{tr("ล้างตัวกรอง")}</Button>
          </div>
        ) : (
          <div className="space-y-2">
            {items.map((c, i) => <ChargerCard key={c.id} c={c} nearest={i === 0} fav={favorites.has(c.id)} onFav={() => onFav(c.id)} onOpen={() => onOpen(c.id)} compat={compat} />)}
          </div>
        )}
      </div>
    </div>
  );
}
