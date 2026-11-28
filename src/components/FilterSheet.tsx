import { tr } from "@/lib/i18n";
import type { Network } from "@/data/networks";
import { BrandBadge } from "./BrandBadge";
import { CONNECTOR_LABEL, CONNECTOR_TYPES, PAYMENTS, PAYMENT_LABEL, type ConnectorType } from "@/data/chargers";
import { effectiveConnectors, KW_STEPS, TIER_NAME, TIER_RANGE, type Filters } from "@/lib/filters";
import { SpeedBolts } from "./SpeedBolts";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Chip } from "./Chip";

const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

interface Props { open: boolean; onOpenChange: (o: boolean) => void; filters: Filters; setFilters: (f: Filters) => void; compat: Set<ConnectorType> | null; networks: { network: Network; count: number }[]; onReset: () => void; resultCount: number }

export function FilterSheet({ open, onOpenChange, filters: f, setFilters, compat, networks, onReset, resultCount }: Props) {
  const conns = effectiveConnectors(f, compat);
  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <section className="py-3"><h4 className="mb-2 text-sm font-semibold">{title}</h4><div className="flex flex-wrap gap-2">{children}</div></section>
  );
  const Row = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => (
    <label className="flex min-h-12 items-center justify-between py-1 font-medium">{label}<Switch checked={checked} onCheckedChange={onChange} aria-label={label} /></label>
  );
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="max-h-[88dvh]">
        <DrawerHeader className="flex-row items-center justify-between text-left">
          <DrawerTitle>{tr("ตัวกรอง")}</DrawerTitle>
          <button type="button" onClick={onReset} className="min-h-11 px-2 text-sm font-medium text-primary-deep">{tr("ล้างตัวกรอง")}</button>
        </DrawerHeader>
        <div className="divide-y overflow-y-auto px-4">
          <Section title={tr("หัวชาร์จ")}>
            {CONNECTOR_TYPES.map((t) => <Chip key={t} active={conns.includes(t)} onClick={() => setFilters({ ...f, connectors: toggle(conns, t) })}>{CONNECTOR_LABEL[t]}</Chip>)}
          </Section>
          <Section title={tr("กำลังไฟขั้นต่ำ")}>
            {KW_STEPS.map((k) => <Chip key={k} active={f.minKw === k} onClick={() => setFilters({ ...f, minKw: f.minKw === k ? 0 : k })}>{k} kW</Chip>)}
          </Section>
          <Section title={tr("เครือข่าย")}>
            {networks.map(({ network: n, count }) => (
              <Chip key={n.id} active={f.networks.includes(n.id)} onClick={() => setFilters({ ...f, networks: toggle(f.networks, n.id) })}>
                <span className="inline-flex items-center gap-1.5"><BrandBadge network={n} size={18} />{n.name}<span className="text-xs opacity-70">{count}</span></span>
              </Chip>
            ))}
          </Section>
          <Section title={tr("การชำระเงิน")}>
            {PAYMENTS.map((p) => <Chip key={p} active={f.payments.includes(p)} onClick={() => setFilters({ ...f, payments: toggle(f.payments, p) })}>{tr(PAYMENT_LABEL[p])}</Chip>)}
          </Section>
          <section className="py-3" aria-label={tr("ความเร็วชาร์จ")}>
            <ul className="grid grid-cols-4 gap-2">
              {([1, 2, 3, 0] as const).map((t) => (
                <li key={t} className="flex flex-col items-center gap-0.5 rounded-xl bg-muted px-1 py-2 text-center">
                  <SpeedBolts tier={t} />
                  <span className="text-xs font-medium leading-tight">{tr(TIER_NAME[t])}</span>
                  <span className="text-[11px] leading-tight text-muted-foreground">{TIER_RANGE[t]}</span>
                </li>
              ))}
            </ul>
          </section>
          <div className="py-2">
            <Row label={tr("เปิดอยู่ตอนนี้")} checked={f.openNow} onChange={(v) => setFilters({ ...f, openNow: v })} />
            <Row label={tr("เฉพาะที่ชอบ")} checked={f.favOnly} onChange={(v) => setFilters({ ...f, favOnly: v })} />
          </div>
        </div>
        <div className="border-t p-4 pb-[calc(env(safe-area-inset-bottom)+16px)]">
          <Button className="h-12 w-full rounded-xl text-base" onClick={() => onOpenChange(false)}>{tr("ดู {n} จุดชาร์จ").replace("{n}", String(resultCount))}</Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
