import { tr, useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { DataMeta } from "@/data/chargers";

export const formatUpdated = (iso: string, lang: string) =>
  new Intl.DateTimeFormat(lang === "th" ? "th-TH" : "en-GB", { timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));

/** Plain source line: where the data comes from and when it was built */
export function DataSource({ meta, className }: { meta: DataMeta | null; className?: string }) {
  const lang = useLang();
  if (!meta) return null;
  return (
    <p className={cn("text-xs text-muted-foreground", className)}>
      {meta.attribution} · {tr("อัปเดต")} {formatUpdated(meta.generated, lang)}
    </p>
  );
}
