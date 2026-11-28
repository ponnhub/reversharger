import { Zap } from "lucide-react";
import { tr } from "@/lib/i18n";
import { TIER_NAME, type SpeedTier } from "@/lib/filters";
import { cn } from "@/lib/utils";

/** 1–3 bolts for the charging-speed tier */
export function SpeedBolts({ tier, label, className }: { tier: SpeedTier; label?: boolean; className?: string }) {
  return (
    <span role="img" aria-label={tr(TIER_NAME[tier])} className={cn("inline-flex items-center gap-0.5 text-primary", className)}>
      <span className="inline-flex">{Array.from({ length: tier }, (_, i) => <Zap key={i} className="-mr-1 size-3.5 fill-current last:mr-0" />)}</span>
      {label && <span className="ml-1 text-xs font-medium text-muted-foreground">{tr(TIER_NAME[tier])}</span>}
    </span>
  );
}
