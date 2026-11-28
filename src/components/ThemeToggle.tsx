import { Monitor, Moon, Sun } from "lucide-react";
import { tr } from "@/lib/i18n";
import { setTheme, useTheme, type Theme } from "@/lib/theme";
import { cn } from "@/lib/utils";

const OPTIONS: { value: Theme; Icon: typeof Sun; label: string }[] = [
  { value: "light", Icon: Sun, label: "สว่าง" },
  { value: "dark", Icon: Moon, label: "มืด" },
  { value: "system", Icon: Monitor, label: "ตามระบบ" },
];

/** Compact Light / Dark / System segmented control */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme } = useTheme();
  return (
    <div role="group" aria-label={tr("ธีม")} className={cn("inline-flex h-9 shrink-0 items-center rounded-full border bg-card p-0.5 shadow-md", className)}>
      {OPTIONS.map(({ value, Icon, label }) => (
        <button key={value} type="button" aria-pressed={theme === value} aria-label={tr(label)} title={tr(label)} onClick={() => setTheme(value)}
          className={cn("grid size-8 place-items-center rounded-full", theme === value ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>
          <Icon className="size-4" />
        </button>
      ))}
    </div>
  );
}
