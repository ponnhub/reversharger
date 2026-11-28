import { tr } from "@/lib/i18n";
import { Zap } from "lucide-react";
import { cn } from "@/lib/utils";

export function Loader({ size = 40, label, className }: { size?: number; label?: string; className?: string }) {
  return (
    <div role="status" aria-label={label ?? tr("กำลังโหลด")} className={cn("flex flex-col items-center gap-2", className)}>
      <div className="relative" style={{ width: size, height: size }}>
        <div className="absolute inset-0 animate-spin rounded-full border-[3px] border-primary/20 border-t-primary" />
        <Zap className="absolute inset-0 m-auto fill-primary text-primary" style={{ width: size * 0.4, height: size * 0.4 }} />
      </div>
      {label && <span className="text-sm font-medium text-foreground">{label}</span>}
    </div>
  );
}
