import { tr } from "@/lib/i18n";
import { cn } from "@/lib/utils";
export function SampleBadge({ className }: { className?: string }) {
  return <span className={cn("inline-flex shrink-0 items-center rounded-full border border-sample-foreground/20 bg-sample px-2 py-0.5 text-xs font-medium text-sample-foreground", className)}>{tr("ข้อมูลตัวอย่าง")}</span>;
}
