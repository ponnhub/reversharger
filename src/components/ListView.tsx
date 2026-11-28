import { tr } from "@/lib/i18n";
import { SearchX } from "lucide-react";
import type { ConnectorType } from "@/data/chargers";
import type { ChargerView } from "@/lib/filters";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ChargerCard } from "./ChargerCard";
import type { DataMeta } from "@/data/chargers";

interface Props { hasPlace: boolean; meta: DataMeta | null; items: ChargerView[]; loading: boolean; favorites: Set<string>; onFav: (id: string) => void; onOpen: (id: string) => void; compat: Set<ConnectorType> | null; onReset: () => void }

export function ListView({ hasPlace, items, loading, favorites, onFav, onOpen, compat, onReset }: Props) {
  return (
    <div className={`absolute inset-0 overflow-y-auto bg-background pb-[calc(env(safe-area-inset-bottom)+80px)] ${hasPlace ? "pt-[calc(env(safe-area-inset-top)+116px)]" : "pt-[calc(env(safe-area-inset-top)+80px)]"}`}>
      <div className="mx-auto max-w-xl px-3">
        <div className="mb-2 px-1">
          <h2 className="font-semibold">{tr("จุดชาร์จ")} {loading ? "" : items.length}</h2>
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
