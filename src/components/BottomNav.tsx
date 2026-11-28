import { tr } from "@/lib/i18n";
import { List, Map, Route } from "lucide-react";
import { cn } from "@/lib/utils";

export type Tab = "map" | "list" | "route";
const TABS = [{ id: "map", label: "แผนที่", icon: Map }, { id: "list", label: "รายการ", icon: List }, { id: "route", label: "เส้นทาง", icon: Route }] as const;

export function BottomNav({ tab, setTab, routeCount }: { tab: Tab; setTab: (t: Tab) => void; routeCount: number }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-[700] border-t bg-card pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto grid h-16 max-w-xl grid-cols-3">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" onClick={() => setTab(id)} aria-current={tab === id ? "page" : undefined}
            className={cn("flex flex-col items-center justify-center gap-0.5 text-xs font-medium", tab === id ? "text-primary-deep" : "text-muted-foreground")}>
            <span className="relative">
              <Icon className={cn("size-6", tab === id && "text-primary")} />
              {id === "route" && routeCount > 0 && <span className="absolute -right-2.5 -top-1.5 grid min-w-4.5 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold leading-4.5 text-primary-foreground">{routeCount}</span>}
            </span>
            {tr(label)}
          </button>
        ))}
      </div>
    </nav>
  );
}
