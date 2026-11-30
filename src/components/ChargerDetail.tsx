import { osmNoteUrl } from "@/lib/mapCenter";
import { BrandBadge } from "./BrandBadge";
import { tr } from "@/lib/i18n";
import { Banknote, Check, Clock, CreditCard, ExternalLink, Flag, Lock, MapPin, Navigation, Nfc, Plus, Smartphone, Wifi, Zap } from "lucide-react";
import { CONNECTOR_LABEL, PAYMENT_LABEL, type ConnectorType, type Payment } from "@/data/chargers";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { formatKm } from "@/lib/geo";
import { hoursLabel } from "@/lib/hours";
import { speedTier, type ChargerView } from "@/lib/filters";
import { appleShowUrl, googleShowUrl } from "@/lib/routes";
import { SpeedBolts } from "./SpeedBolts";
import { cn } from "@/lib/utils";
import { FavButton, OpenPill } from "./ChargerBits";

const IOS_URL = "https://apps.apple.com/th/app/reversharger/id1492566430";
const PLAY_SEARCH = "https://play.google.com/store/search?q=ReverSharger&c=apps";
const reverShargerUrl = () => (typeof navigator !== "undefined" && /iPhone|iPad|iPod/i.test(navigator.userAgent) ? IOS_URL : PLAY_SEARCH);

const PAY_ICON: Record<Payment, typeof Smartphone> = { app: Smartphone, credit: CreditCard, contactless: Wifi, card: Nfc };
const SOURCE_LABEL: Record<string, string> = { osm: "OpenStreetMap", ocm: "Open Charge Map", supercharge: "supercharge.info", dgt: "data.go.th" };
const ACCESS_LABEL: Record<string, string> = { customers: "เฉพาะลูกค้า", permissive: "เปิดให้ใช้ทั่วไป", members: "เฉพาะสมาชิก" };

interface Props {
  c: ChargerView | null; distanceFromUser: number; onClose: () => void; compat: Set<ConnectorType> | null;
  fav: boolean; onFav: () => void; inRoute: boolean; onToggleRoute: () => void; onNavigate: () => void;
}

function Row({ icon: Icon, title, children }: { icon: typeof Zap; title: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[24px_minmax(0,1fr)] gap-3 py-3">
      <Icon className="mt-0.5 size-5 text-primary" />
      <div className="min-w-0"><div className="text-xs font-medium text-muted-foreground">{title}</div><div className="mt-1">{children}</div></div>
    </div>
  );
}
const Unknown = () => <span className="text-sm text-muted-foreground">{tr("ไม่ระบุ")}</span>;

export function ChargerDetail({ c, distanceFromUser, onClose, compat, fav, onFav, inRoute, onToggleRoute, onNavigate }: Props) {
  return (
    <Drawer open={!!c} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent className="max-h-[90dvh]">
        {c && (
          <>
            <DrawerHeader className="text-left">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5"><BrandBadge network={c.network} size={24} /><span className="text-sm font-medium text-muted-foreground">{c.operatorLabel}</span><SpeedBolts tier={speedTier(c.stationKw)} label /></div>
                  <DrawerTitle className="mt-1 text-xl leading-snug">{c.displayName}</DrawerTitle>
                  <DrawerDescription className="mt-1 flex flex-wrap items-center gap-x-2"><MapPin className="size-3.5" />{c.address ? `${c.address} · ` : ""}<span className="font-semibold text-primary-deep">{formatKm(distanceFromUser)}</span></DrawerDescription>
                </div>
                <FavButton fav={fav} onToggle={onFav} />
              </div>
            </DrawerHeader>
            <div className="divide-y overflow-y-auto px-4">
              <Row icon={Zap} title={tr("หัวชาร์จ")}>
                {c.connectors.length ? (
                  <ul className="space-y-1.5">
                    {c.connectors.map((k, i) => {
                      const ok = !compat || compat.has(k.type);
                      return (
                        <li key={i} className={cn("flex flex-wrap items-center gap-x-2 text-sm", !ok && "opacity-50")}>
                          <span className="font-semibold">{CONNECTOR_LABEL[k.type]}</span>
                          {k.kw !== null ? <span>{k.kw} kW</span> : <span className="text-muted-foreground">{tr("ไม่ทราบกำลังไฟ")}</span>}
                          {k.count !== null && <span className="text-muted-foreground">× {k.count}</span>}
                          {!ok && <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{tr("ไม่รองรับรถคุณ")}</span>}
                        </li>
                      );
                    })}
                  </ul>
                ) : c.maxKw !== null ? <span className="text-sm text-muted-foreground">{c.maxKw} kW</span> : <Unknown />}
              </Row>
              {c.points !== null && <Row icon={Zap} title={tr("จำนวนหัวชาร์จ")}><span className="text-sm">{c.points}</span></Row>}
              <Row icon={Clock} title={tr("เวลาเปิด")}>{c.parsedHours ? <div className="flex flex-wrap items-center gap-2 text-sm">{hoursLabel(c.parsedHours)}<OpenPill open={c.open} /></div> : <Unknown />}</Row>
              <Row icon={Banknote} title={tr("ค่าบริการ")}>{c.fee === null ? <Unknown /> : <span className="text-sm">{c.fee ? tr("มีค่าบริการ") : tr("ฟรี")}</span>}</Row>
              {c.priceNote && /thb|฿|baht|kwh|hour|min/i.test(c.priceNote) && <Row icon={Banknote} title={tr("ราคา")}><span className="text-sm">{c.priceNote}</span></Row>}
              <Row icon={CreditCard} title={tr("การชำระเงิน")}>
                {c.payments.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {c.payments.map((p) => { const I = PAY_ICON[p]; return <span key={p} className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-medium"><I className="size-3.5" />{tr(PAYMENT_LABEL[p])}</span>; })}
                  </div>
                ) : <Unknown />}
              </Row>
              {c.access && <Row icon={Lock} title={tr("การเข้าใช้")}><span className="text-sm">{ACCESS_LABEL[c.access] ? tr(ACCESS_LABEL[c.access]!) : c.access}</span></Row>}
              <div className="flex flex-wrap gap-2 py-3">
                <a href={googleShowUrl(c)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-medium text-primary-deep hover:bg-muted">
                  <MapPin className="size-4" />{tr("ดูใน Maps")}
                </a>
                <a href={appleShowUrl(c)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-medium text-muted-foreground hover:bg-muted">
                  <MapPin className="size-4" />Apple Maps
                </a>
                {c.operator === "ReverSharger" && (
                  <a href={reverShargerUrl()} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-medium text-primary-deep hover:bg-muted">
                    <ExternalLink className="size-4" />{tr("เปิดในแอป ReverSharger")}
                  </a>
                )}
                {(c.osm || c.ocmId) && (
                  <a href={c.osm ? `https://www.openstreetmap.org/${c.osm}` : `https://openchargemap.org/site/poi/details/${c.ocmId}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-medium text-muted-foreground hover:bg-muted">
                    <ExternalLink className="size-4" />{c.osm ? tr("ดูใน OpenStreetMap") : tr("ดูใน Open Charge Map")}
                  </a>
                )}
              </div>
              <p className="text-xs text-muted-foreground">{tr("แหล่งข้อมูล")}: {c.sources.map((x) => SOURCE_LABEL[x] ?? x).join(", ")}</p>
              <a href={osmNoteUrl(c.lat, c.lng, 19)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 pb-2 text-sm font-medium text-primary-deep hover:underline"><Flag className="size-4" />{tr("แจ้งข้อมูลผิด")}</a>
            </div>
            <div className="grid grid-cols-2 gap-2 border-t p-4 pb-[calc(env(safe-area-inset-bottom)+16px)]">
              <Button className="h-12 rounded-xl text-base" onClick={onNavigate}><Navigation className="size-4" />{tr("นำทาง")}</Button>
              <Button variant="secondary" className="h-12 rounded-xl text-base" onClick={onToggleRoute}>
                {inRoute ? <><Check className="size-4" />{tr("ในเส้นทาง")}</> : <><Plus className="size-4" />{tr("เพิ่มในเส้นทาง")}</>}
              </Button>
            </div>
          </>
        )}
      </DrawerContent>
    </Drawer>
  );
}
