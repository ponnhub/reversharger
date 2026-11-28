import { tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const KEY = "chargeNearMe:v1:splashSeen";

export function Splash() {
  const [phase, setPhase] = useState<"show" | "fade" | "gone">("show");
  useEffect(() => {
    const boot = document.getElementById("boot");
    let seen = false;
    try { seen = sessionStorage.getItem(KEY) === "1"; sessionStorage.setItem(KEY, "1"); } catch { /* ignore */ }
    if (seen) {
      boot?.classList.add("gone");
      setPhase("gone");
      const t = setTimeout(() => { if (boot) boot.style.display = "none"; }, 400);
      return () => clearTimeout(t);
    }
    if (boot) boot.style.display = "none";
    const t1 = setTimeout(() => setPhase("fade"), 1200);
    const t2 = setTimeout(() => setPhase("gone"), 1600);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);
  if (phase === "gone") return null;
  return (
    <div aria-hidden="true" className={cn("bg-splash fixed inset-0 z-[9998] flex flex-col items-center justify-center gap-4 text-primary-foreground transition-opacity duration-400", phase === "fade" && "opacity-0")}>
      <img src={`${import.meta.env.BASE_URL}icon-512.png`} alt="" width={96} height={96} className="animate-logo-pulse size-24 rounded-[22%] shadow-xl ring-4 ring-white/70" />
      <span className="text-2xl font-bold">{tr("ชาร์จใกล้ฉัน")}</span>
    </div>
  );
}
