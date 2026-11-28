import { setLang, tr, useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function LangToggle({ className }: { className?: string }) {
  const lang = useLang();
  return (
    <div role="group" aria-label={tr("ภาษา")} className={cn("inline-flex h-9 shrink-0 items-center rounded-full border bg-card p-0.5 text-xs font-semibold shadow-md", className)}>
      {(["en", "th"] as const).map((l) => (
        <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)}
          className={cn("h-8 min-w-9 rounded-full px-2", lang === l ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>{l.toUpperCase()}</button>
      ))}
    </div>
  );
}
