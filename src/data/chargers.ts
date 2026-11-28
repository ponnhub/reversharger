// Real station data: built by scripts/fetch-chargers.mjs from OpenStreetMap (© OpenStreetMap contributors, ODbL).
// Missing values are null and shown as "Unknown" in the UI; nothing is guessed.
export type ConnectorType = "CCS2" | "Type2" | "CHAdeMO" | "GBT" | "Type1" | "Schuko";
export type Payment = "app" | "credit" | "contactless" | "card";

export interface Connector { type: ConnectorType; kw: number | null; count: number | null }
export interface Charger {
  id: string; name: string | null; nameEn: string | null; nameTh: string | null; operator: string | null;
  lat: number; lng: number; address: string | null; connectors: Connector[]; points: number | null;
  hours: string | null; payments: Payment[]; fee: boolean | null; access: string | null; osm: string | null; ocmId: number | null; priceNote: string | null;
  /** highest kW when the source gives a power but no socket type */
  maxKw: number | null; sources: string[];
}
export interface DataMeta { source: string; license: string; attribution: string; generated: string; osmBase: string | null; count: number; credits?: string[]; merge?: Record<string, { candidates: number; matched: number; added: number }> }
export interface ChargerData { meta: DataMeta; stations: Charger[] }

export const CONNECTOR_TYPES: ConnectorType[] = ["CCS2", "Type2", "CHAdeMO", "GBT"];
export const CONNECTOR_LABEL: Record<string, string> = { CCS2: "CCS2", Type2: "Type 2", CHAdeMO: "CHAdeMO", GBT: "GB/T", Type1: "Type 1", Schuko: "Schuko" };
export const PAYMENTS: Payment[] = ["app", "credit", "contactless", "card"];
export const PAYMENT_LABEL: Record<Payment, string> = { app: "แอปของผู้ให้บริการ", credit: "บัตรเครดิต", contactless: "แตะจ่าย", card: "บัตรสมาชิก/NFC" };

export async function loadChargers(): Promise<ChargerData> {
  const r = await fetch(`${import.meta.env.BASE_URL}data/chargers-th.json`);
  if (!r.ok) throw new Error(`chargers HTTP ${r.status}`);
  return (await r.json()) as ChargerData;
}
