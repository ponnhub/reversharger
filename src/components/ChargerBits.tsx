import { tr } from "@/lib/i18n";
import { Heart } from "lucide-react";
import { CONNECTOR_LABEL, type Charger, type ConnectorType } from "@/data/chargers";
import { cn } from "@/lib/utils";

export function ConnectorBadges({ c, compat }: { c: Charger; compat: Set<ConnectorType> | null }) {
  const types = [...new Set(c.connectors.map((k) => k.type))];
  if (!types.length) return <span className="text-xs text-muted-foreground">{tr("หัวชาร์จ")}: {tr("ไม่ระบุ")}</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {types.map((t) => {
        const ok = !compat || compat.has(t);
        return <span key={t} className={cn("rounded-md border px-1.5 py-0.5 text-xs font-medium", ok ? "border-primary/30 bg-secondary text-secondary-foreground" : "border-border text-muted-foreground opacity-50 line-through")}>{CONNECTOR_LABEL[t]}</span>;
      })}
    </div>
  );
}

export function OpenPill({ open }: { open: boolean | null }) {
  if (open === null) return null;
  return <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", open ? "bg-open/10 text-open" : "bg-muted text-closed")}><span className={cn("size-1.5 rounded-full", open ? "bg-open" : "bg-closed")} />{open ? tr("เปิดอยู่") : tr("ปิดแล้ว")}</span>;
}

export function FavButton({ fav, onToggle, className }: { fav: boolean; onToggle: () => void; className?: string }) {
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); onToggle(); }} aria-label={fav ? tr("เลิกชอบ") : tr("เพิ่มในที่ชอบ")} aria-pressed={fav}
      className={cn("grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-muted", className)}>
      <Heart className={cn("size-5", fav ? "fill-destructive text-destructive" : "text-muted-foreground")} />
    </button>
  );
}
