#!/usr/bin/env node
// Builds public/data/chargers-th.json from OpenStreetMap (amenity=charging_station in Thailand) via Overpass,
// merged with Open Charge Map (CC BY 4.0) when OCM_API_KEY is set (env only; never committed or sent to the client).
// Data © OpenStreetMap contributors, ODbL. Nothing is guessed: tags that are missing or implausible stay null.
// Usage: node scripts/fetch-chargers.mjs [saved-overpass.json] [saved-ocm.json]
import { writeFileSync, readFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const OUT = new URL("../public/data/chargers-th.json", import.meta.url).pathname;
const ENDPOINTS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter"];
const QUERY = `[out:json][timeout:180];
area["ISO3166-1"="TH"][admin_level=2]->.a;
(node["amenity"="charging_station"](area.a);way["amenity"="charging_station"](area.a);relation["amenity"="charging_station"](area.a););
out center tags;`;
const UA = "reversharger-pages/1.0 (+https://github.com/ponnhub/reversharger)";

async function fetchOverpass() {
  // `node scripts/fetch-chargers.mjs overpass.json` re-uses a saved Overpass response instead of querying
  if (process.argv[2]) return JSON.parse(readFileSync(process.argv[2], "utf8"));
  let last;
  for (const url of [...ENDPOINTS, ...ENDPOINTS]) {
    try {
      const r = await fetch(url, { method: "POST", headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body: "data=" + encodeURIComponent(QUERY), signal: AbortSignal.timeout(90000) });
      if (!r.ok) throw new Error(`${url} -> HTTP ${r.status}`);
      const j = await r.json();
      if (!Array.isArray(j.elements) || j.elements.length < 100) throw new Error(`${url} -> only ${j.elements?.length} elements`);
      return j;
    } catch (e) { last = e; console.error("overpass failed:", String(e)); }
  }
  throw last;
}

// ---- operator normalisation (from brand / operator / network / name only) ----
const RULES = [
  [/rêver|rever|sharge/i, "ReverSharger"],
  [/pea\s*volta|volta/i, "PEA Volta"],
  [/elex/i, "EleXA"],
  [/^ea\b|ea\s*anywhere/i, "EA Anywhere"],
  [/ptt|pluz/i, "PTT EV Station PluZ"],
  [/evolt|bangchak/i, "EVolt (Bangchak)"],
  [/tesla/i, "Tesla"],
  [/^mg\b|mg\s*super/i, "MG"],
  [/byd/i, "BYD"],
  [/^pea$/i, "PEA"],
  [/^mea\b/i, "MEA"],
];
const IGNORE = /^(private|yes|no|-|\d+)$/i;
function operatorOf(t) {
  for (const raw of [t.brand, t.operator, t.network, t["brand:en"], t["operator:en"]]) {
    if (!raw || IGNORE.test(raw.trim())) continue;
    for (const [re, label] of RULES) if (re.test(raw)) return label;
  }
  for (const raw of [t.brand, t.operator, t.network]) if (raw && !IGNORE.test(raw.trim())) return raw.trim();
  if (t.name) for (const [re, label] of RULES) if (label !== "BYD" && re.test(t.name) && !/ev charging station/i.test(t.name)) return label;
  return null;
}

// ---- sockets ----
const SOCKETS = { type2: "Type2", type2_cable: "Type2", type2_combo: "CCS2", ccs: "CCS2", chademo: "CHAdeMO", gb_t: "GBT", gb_t_dc: "GBT", gb_t_ac: "GBT", type1: "Type1", schuko: "Schuko" };
const AC = new Set(["Type2", "Type1", "Schuko"]);
const num = (s) => { const m = /^\s*([0-9]+(?:\.[0-9]+)?)/.exec(String(s ?? "")); return m ? Number(m[1]) : null; };
function connectorsOf(t) {
  const out = new Map();
  for (const [k, type] of Object.entries(SOCKETS)) {
    if (!(`socket:${k}` in t)) continue;
    const v = t[`socket:${k}`];
    if (v === "0" || v === "no") continue;
    let count = v === "yes" ? null : num(v);
    if (count !== null && (count < 1 || count > 20)) count = null; // e.g. 150 is a kW typo, not a count
    let kw = null;
    for (const part of String(t[`socket:${k}:output`] ?? "").split(";")) { const n = num(part); if (n !== null && n > 0 && n <= 600 && (kw === null || n > kw)) kw = n; }
    if (kw !== null && AC.has(type) && kw > 43) kw = null; // implausible AC power
    const prev = out.get(type);
    if (!prev) out.set(type, { type, kw, count });
    else { prev.kw = Math.max(prev.kw ?? 0, kw ?? 0) || null; prev.count = prev.count !== null && count !== null ? prev.count + count : prev.count ?? count; }
  }
  return [...out.values()];
}

function paymentsOf(t) {
  const p = [];
  if (t["authentication:app"] === "yes") p.push("app");
  if (t["payment:credit_cards"] === "yes" || t["payment:debit_cards"] === "yes") p.push("credit");
  if (t["payment:contactless"] === "yes") p.push("contactless");
  if (t["authentication:nfc"] === "yes" || t["authentication:membership_card"] === "yes") p.push("card");
  return p;
}

const raw = await fetchOverpass();
const stations = [];
let skippedPrivate = 0;
for (const e of raw.elements) {
  const t = e.tags ?? {};
  const lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon;
  if (typeof lat !== "number" || typeof lng !== "number") continue;
  if (t.access === "private" || t.access === "no") { skippedPrivate++; continue; }
  let pts = num(t.capacity); if (pts !== null && (pts < 1 || pts > 20)) pts = null;
  const addr = [t["addr:subdistrict"], t["addr:district"], t["addr:province"]].filter(Boolean).join(" ") || null;
  stations.push({
    id: `${e.type[0]}${e.id}`, name: t.name ?? null, nameEn: t["name:en"] ?? null, nameTh: t["name:th"] ?? null,
    operator: operatorOf(t), lat: +lat.toFixed(6), lng: +lng.toFixed(6), address: addr,
    connectors: connectorsOf(t), points: pts, hours: t.opening_hours ?? null, payments: paymentsOf(t),
    fee: t.fee === "yes" ? true : t.fee === "no" ? false : null,
    access: t.access && t.access !== "yes" ? t.access : null,
    osm: `${e.type}/${e.id}`, ocmId: null, priceNote: null,
  });
}

// ---- Open Charge Map merge ----
const OCM_TYPES = [[/ccs|combo/i, "CCS2"], [/chademo/i, "CHAdeMO"], [/gb\/t/i, "GBT"], [/type 2/i, "Type2"], [/type 1|j1772/i, "Type1"]];
const OCM_NO_OP = /^\(.*\)$/;
const distM = (a, b) => { const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r; const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2; return 12742000 * Math.asin(Math.sqrt(h)); };
async function fetchOcm() {
  if (process.argv[3]) return JSON.parse(readFileSync(process.argv[3], "utf8"));
  const key = process.env.OCM_API_KEY?.trim();
  if (!key) { console.error("OCM_API_KEY not set: skipping Open Charge Map"); return null; }
  const r = await fetch("https://api.openchargemap.io/v3/poi?output=json&countrycode=TH&maxresults=2000&verbose=false", { headers: { "X-API-Key": key, "User-Agent": UA }, signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error(`Open Charge Map -> HTTP ${r.status}`); // fail loudly: don't silently drop OCM stations from a refresh
  return r.json();
}
function ocmStation(o) {
  const a = o.AddressInfo ?? {};
  if (typeof a.Latitude !== "number" || typeof a.Longitude !== "number") return null;
  if (/planned|removed|not operational permanently/i.test(o.StatusType?.Title ?? "")) return null;
  const conns = new Map();
  for (const c of o.Connections ?? []) {
    const title = c.ConnectionType?.Title ?? "";
    const type = (OCM_TYPES.find(([re]) => re.test(title)) ?? [])[1];
    if (!type) continue;
    let kw = typeof c.PowerKW === "number" && c.PowerKW > 0 && c.PowerKW <= 600 ? c.PowerKW : null;
    if (kw !== null && AC.has(type) && kw > 43) kw = null;
    let count = Number.isInteger(c.Quantity) && c.Quantity >= 1 && c.Quantity <= 20 ? c.Quantity : null;
    const prev = conns.get(type);
    if (!prev) conns.set(type, { type, kw, count });
    else { prev.kw = Math.max(prev.kw ?? 0, kw ?? 0) || null; prev.count = prev.count !== null && count !== null ? prev.count + count : prev.count ?? count; }
  }
  const opRaw = o.OperatorInfo?.Title?.trim();
  const op = opRaw && !OCM_NO_OP.test(opRaw) ? operatorOf({ operator: opRaw }) : null;
  const cost = typeof o.UsageCost === "string" ? o.UsageCost.trim() : "";
  const usage = o.UsageType?.Title ?? "";
  let pts = Number.isInteger(o.NumberOfPoints) && o.NumberOfPoints >= 1 && o.NumberOfPoints <= 20 ? o.NumberOfPoints : null;
  return {
    id: `o${o.ID}`, name: a.Title?.trim() || null, nameEn: null, nameTh: null, operator: op,
    lat: +a.Latitude.toFixed(6), lng: +a.Longitude.toFixed(6),
    address: [a.AddressLine1, a.AddressLine2, a.Town, a.StateOrProvince].map((x) => x?.trim()).filter(Boolean).join(" ") || null,
    connectors: [...conns.values()], points: pts, hours: null, payments: [],
    fee: /^free$/i.test(cost) ? false : /\d/.test(cost) ? true : null,
    access: /membership/i.test(usage) ? "members" : /private/i.test(usage) ? null : null,
    osm: null, ocmId: o.ID, priceNote: /\d|free/i.test(cost) && cost.length <= 120 ? cost : null,
  };
}
const ocmStats = { fetched: 0, matched: 0, added: 0, filledStations: 0, filledFields: 0 };
const ocmRaw = await fetchOcm();
if (ocmRaw) {
  ocmStats.fetched = ocmRaw.length;
  for (const o of ocmRaw) {
    const ocm = ocmStation(o);
    if (!ocm) continue;
    let best = null, bestD = 60;
    for (const s of stations) { if (s.osm === null) continue; const d = distM(s, ocm); if (d <= bestD) { best = s; bestD = d; } }
    if (!best) { stations.push(ocm); ocmStats.added++; continue; }
    ocmStats.matched++;
    let filled = 0;
    for (const k of ["name", "operator", "address", "points", "fee", "access", "priceNote"]) if (best[k] === null && ocm[k] !== null) { best[k] = ocm[k]; filled++; }
    if (!best.connectors.length && ocm.connectors.length) { best.connectors = ocm.connectors; filled++; }
    else for (const c of best.connectors) { const m = ocm.connectors.find((x) => x.type === c.type); if (m) { if (c.kw === null && m.kw !== null) { c.kw = m.kw; filled++; } if (c.count === null && m.count !== null) { c.count = m.count; filled++; } } }
    best.ocmId = best.ocmId ?? ocm.ocmId;
    if (filled) { ocmStats.filledStations++; ocmStats.filledFields += filled; }
  }
}
stations.sort((a, b) => a.id.localeCompare(b.id));
const meta = { source: ocmRaw ? "OpenStreetMap via Overpass API + Open Charge Map" : "OpenStreetMap via Overpass API", license: ocmRaw ? "ODbL; CC BY 4.0" : "ODbL", attribution: ocmRaw ? "© OpenStreetMap contributors, Open Charge Map (CC BY 4.0)" : "© OpenStreetMap contributors", ocm: ocmRaw ? ocmStats : null, generated: new Date().toISOString(), osmBase: raw.osm3s?.timestamp_osm_base ?? null, count: stations.length };
mkdirSync(dirname(OUT), { recursive: true });
// one station per line, meta on its own line, so git diffs show real station changes
writeFileSync(OUT, `{"meta":${JSON.stringify(meta)},\n"stations":[\n${stations.map((x) => JSON.stringify(x)).join(",\n")}\n]}\n`);
const cnt = (f) => stations.filter(f).length;
console.log(JSON.stringify({ total: stations.length, skippedPrivate, withKw: cnt((s) => s.connectors.some((c) => c.kw)), withConnectors: cnt((s) => s.connectors.length), withHours: cnt((s) => s.hours), withPayments: cnt((s) => s.payments.length), withFee: cnt((s) => s.fee !== null), reversharger: cnt((s) => s.operator === "ReverSharger"), ocm: ocmStats }));
const ops = {}; for (const s of stations) ops[s.operator ?? "(unknown)"] = (ops[s.operator ?? "(unknown)"] ?? 0) + 1;
console.log(Object.entries(ops).sort((a, b) => b[1] - a[1]).slice(0, 25));
