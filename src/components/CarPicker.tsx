import { tr } from "@/lib/i18n";
import { useState } from "react";
import { Check, Search } from "lucide-react";
import { CARS } from "@/data/cars";
import { CONNECTOR_LABEL } from "@/data/chargers";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { cn } from "@/lib/utils";

export function CarPicker({ open, onOpenChange, carId, onPick }: { open: boolean; onOpenChange: (o: boolean) => void; carId: string; onPick: (id: string) => void }) {
  const [q, setQ] = useState("");
  const list = CARS.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[88dvh]">
        <DrawerHeader className="text-left"><DrawerTitle>{tr("เลือกรถของคุณ")}</DrawerTitle></DrawerHeader>
        <div className="px-4 pb-2">
          <div className="flex h-11 items-center gap-2 rounded-xl border bg-muted px-3">
            <Search className="size-4 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} aria-label={tr("ค้นหารุ่นรถ")} placeholder={tr("ค้นหารุ่นรถ")} className="min-w-0 flex-1 bg-transparent text-base outline-hidden" />
          </div>
        </div>
        <ul className="overflow-y-auto px-2 pb-[calc(env(safe-area-inset-bottom)+16px)]">
          {list.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => { onPick(c.id); onOpenChange(false); }}
                className={cn("flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-muted", c.id === carId && "bg-secondary")}>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{c.name}</span>
                  {!c.any && <span className="mt-1 flex flex-wrap gap-1">{c.connectors.map((k) => <span key={k} className="rounded-md border px-1.5 py-0.5 text-xs text-muted-foreground">{CONNECTOR_LABEL[k]}</span>)}</span>}
                </span>
                {c.id === carId && <Check className="size-5 shrink-0 text-primary" />}
              </button>
            </li>
          ))}
        </ul>
      </DrawerContent>
    </Drawer>
  );
}
