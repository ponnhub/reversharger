#!/usr/bin/env node
// Builds public/data/chargers-th.json from OpenStreetMap (amenity=charging_station in Thailand) via Overpass.
// Data © OpenStreetMap contributors, ODbL. Nothing is guessed: tags that are missing or implausible stay null.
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
    osm: `${e.type}/${e.id}`,
  });
}
stations.sort((a, b) => a.id.localeCompare(b.id));
const meta = { source: "OpenStreetMap via Overpass API", license: "ODbL", attribution: "© OpenStreetMap contributors", generated: new Date().toISOString(), osmBase: raw.osm3s?.timestamp_osm_base ?? null, count: stations.length };
mkdirSync(dirname(OUT), { recursive: true });
// one station per line, meta on its own line, so git diffs show real station changes
writeFileSync(OUT, `{"meta":${JSON.stringify(meta)},\n"stations":[\n${stations.map((x) => JSON.stringify(x)).join(",\n")}\n]}\n`);
const cnt = (f) => stations.filter(f).length;
console.log(JSON.stringify({ total: stations.length, skippedPrivate, withKw: cnt((s) => s.connectors.some((c) => c.kw)), withConnectors: cnt((s) => s.connectors.length), withHours: cnt((s) => s.hours), withPayments: cnt((s) => s.payments.length), withFee: cnt((s) => s.fee !== null), reversharger: cnt((s) => s.operator === "ReverSharger") }));
const ops = {}; for (const s of stations) ops[s.operator ?? "(unknown)"] = (ops[s.operator ?? "(unknown)"] ?? 0) + 1;
console.log(Object.entries(ops).sort((a, b) => b[1] - a[1]).slice(0, 25));
