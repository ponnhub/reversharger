import raw from "./networks.json";
import { ALTERVIM_AS_ELEXA, REVER_LOOSE_ALIAS } from "@/lib/flags";

export interface Network { id: string; name: string; logo: string | null; op: RegExp; nm: RegExp | null }

/** Canonical charging networks. `op` is matched on the operator/brand tag; `nm` only on names that state the network itself.
 *  Host-station names (e.g. a PTT petrol station) never set a network. */
export const NETWORKS: Network[] = raw.filter((n) => !(ALTERVIM_AS_ELEXA && n.id === "altervim")).map((n) => ({
  id: n.id, name: n.name, logo: "logo" in n ? (n.logo as string) : null,
  op: new RegExp(ALTERVIM_AS_ELEXA && n.id === "elexa" ? `${n.op}|altervim` : !REVER_LOOSE_ALIAS && n.id === "reversharger" ? "r[eê]versharger" : n.op, "i"), nm: n.nm ? new RegExp(n.nm, "i") : null,
}));
const BY_ID = new Map(NETWORKS.map((n) => [n.id, n]));
export const networkById = (id: string) => BY_ID.get(id) ?? null;

export function networkOf(c: { operator: string | null; name: string | null; nameEn: string | null; nameTh: string | null }): Network | null {
  if (c.operator) { const n = NETWORKS.find((x) => x.op.test(c.operator!)); if (n) return n; }
  const names = [c.name, c.nameEn, c.nameTh].filter(Boolean).join(" ");
  if (names) { const n = NETWORKS.find((x) => x.nm && x.nm.test(names)); if (n) return n; }
  return null;
}

export const logoUrl = (n: Network | null) => (n?.logo ? `${import.meta.env.BASE_URL}brands/${n.logo}` : null);
