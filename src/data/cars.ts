import { tr } from "@/lib/i18n";
import type { ConnectorType } from "./chargers";

export type CarConnector = ConnectorType | "Type1";
export interface Car { id: string; name: string; connectors: CarConnector[]; maxDcKw?: number; any?: boolean }

const STD: CarConnector[] = ["CCS2", "Type2"];
export const DEFAULT_CAR_ID = "byd-atto-2";
export const CARS: Car[] = [
  { id: "byd-atto-2", name: "BYD Atto 2", connectors: STD, maxDcKw: 65 },
  { id: "byd-atto-3", name: "BYD Atto 3", connectors: STD, maxDcKw: 88 },
  { id: "byd-dolphin", name: "BYD Dolphin", connectors: STD, maxDcKw: 88 },
  { id: "byd-seal", name: "BYD Seal", connectors: STD, maxDcKw: 150 },
  { id: "byd-sealion-7", name: "BYD Sealion 7", connectors: STD, maxDcKw: 150 },
  { id: "mg4", name: "MG4 Electric", connectors: STD, maxDcKw: 135 },
  { id: "mg-zs-ev", name: "MG ZS EV", connectors: STD, maxDcKw: 76 },
  { id: "neta-v", name: "Neta V", connectors: STD, maxDcKw: 50 },
  { id: "ora-good-cat", name: "ORA Good Cat", connectors: STD, maxDcKw: 64 },
  { id: "tesla-model-3", name: "Tesla Model 3", connectors: STD, maxDcKw: 170 },
  { id: "tesla-model-y", name: "Tesla Model Y", connectors: STD, maxDcKw: 250 },
  { id: "volvo-ex30", name: "Volvo EX30", connectors: STD, maxDcKw: 153 },
  { id: "nissan-leaf", name: "Nissan Leaf", connectors: ["CHAdeMO", "Type1"], maxDcKw: 50 },
  { id: "other", get name() { return tr("อื่น ๆ (ทุกหัวชาร์จ)"); }, connectors: [], any: true },
];

export const findCar = (id: string): Car => CARS.find((c) => c.id === id) ?? CARS[0]!;
/** null = every connector is compatible */
export function compatibleSet(car: Car): Set<ConnectorType> | null {
  if (car.any) return null;
  return new Set(car.connectors.filter((c): c is ConnectorType => c !== "Type1"));
}

