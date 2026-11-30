import { useState } from "react";
import { Car, ChevronRight, Flag, Info, MoreHorizontal } from "lucide-react";
import { mapView, osmNoteUrl } from "@/lib/mapCenter";
import { tr, useLang } from "@/lib/i18n";
import type { DataMeta } from "@/data/chargers";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { cn } from "@/lib/utils";
import { LangToggle } from "./LangToggle";
import { ThemeToggle } from "./ThemeToggle";
import { formatUpdated } from "./DataSource";

interface Props { carName: string; onOpenCar: () => void; meta: DataMeta | null; className?: string }

/** One "⋯" button that opens a bottom sheet with the rarely used controls */
export function OverflowMenu({ carName, onOpenCar, meta, className }: Props) {
  const [open, setOpen] = useState(false);
  const [noteUrl, setNoteUrl] = useState("");
  const lang = useLang();
  return (
    <>
      <button type="button" aria-label={tr("เพิ่มเติม")} aria-haspopup="dialog" aria-expanded={open} onClick={() => { setNoteUrl(osmNoteUrl(mapView.lat, mapView.lng, mapView.zoom)); setOpen(true); }}
        className={cn("grid size-10 shrink-0 place-items-center rounded-full hover:bg-muted", className)}>
        <MoreHorizontal className="size-5" />
      </button>
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent className="max-h-[88dvh]">
          <DrawerHeader className="text-left"><DrawerTitle>{tr("เพิ่มเติม")}</DrawerTitle></DrawerHeader>
          <div className="space-y-1 overflow-y-auto px-4 pb-[calc(env(safe-area-inset-bottom)+20px)]">
            <div className="flex min-h-14 items-center justify-between gap-3">
              <span className="font-medium">{tr("ธีม")}</span>
              <ThemeToggle className="shadow-none" />
            </div>
            <div className="flex min-h-14 items-center justify-between gap-3 border-t">
              <span className="font-medium">{tr("ภาษา")}</span>
              <LangToggle className="shadow-none" />
            </div>
            <button type="button" onClick={() => { setOpen(false); setTimeout(onOpenCar, 250); }}
              className="flex min-h-14 w-full items-center gap-3 border-t text-left">
              <Car className="size-5 shrink-0 text-primary" />
              <span className="min-w-0 flex-1"><span className="block font-medium">{tr("รถ")}</span><span className="block truncate text-sm text-muted-foreground">{carName}</span></span>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
            </button>
            <a href={noteUrl} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)} className="flex min-h-14 w-full items-center gap-3 border-t text-left">
              <Flag className="size-5 shrink-0 text-primary" />
              <span className="min-w-0 flex-1"><span className="block font-medium">{tr("แจ้งจุดชาร์จที่ขาดหรือผิด")}</span><span className="block text-sm text-muted-foreground">{tr("เปิด OpenStreetMap")}</span></span>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" />
            </a>
            {meta && (
              <div className="flex gap-3 border-t py-3">
                <Info className="mt-0.5 size-5 shrink-0 text-primary" />
                <div className="min-w-0"><span className="block font-medium">{tr("แหล่งข้อมูล")}</span>
                  <p className="text-sm text-muted-foreground">{meta.attribution} · {tr("อัปเดต")} {formatUpdated(meta.generated, lang)}</p></div>
              </div>
            )}
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
