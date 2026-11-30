#!/usr/bin/env node
// Builds public/data/chargers-th.json from OpenStreetMap (amenity=charging_station in Thailand) via Overpass,
// merged with Open Charge Map (CC BY 4.0) when OCM_API_KEY is set (env only; never committed or sent to the client).
// Data © OpenStreetMap contributors, ODbL. Nothing is guessed: tags that are missing or implausible stay null.
// Usage: node scripts/fetch-chargers.mjs [saved-overpass.json] [saved-ocm.json]
import { writeFileSync, readFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const OUT = new URL("../public/data/chargers-th.json", import.meta.url).pathname;
const DATA_DIR = new URL("./data/", import.meta.url).pathname;
const ENDPOINTS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter"];
const QUERY = `[out:json][timeout:180];
area["ISO3166-1"="TH"][admin_level=2]->.a;
(node["amenity"="charging_station"](area.a);way["amenity"="charging_station"](area.a);relation["amenity"="charging_station"](area.a););
out center tags;`;
const UA = "reversharger-pages/1.0 (+https://github.com/ponnhub/reversharger)";

async function fetchOverpass() {
  // `node scripts/fetch-chargers.mjs overpass.json` re-uses a saved Overpass response instead of querying
  if (process.argv[2]) return JSON.parse(readFileSync(process.argv[2], "utf8"));
  const cache = DATA_DIR + "overpass-th.json";
  let last;
  for (let round = 0; round < 4; round++) {
    for (const url of ENDPOINTS) {
      try {
        const r = await fetch(url, { method: "POST", headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body: "data=" + encodeURIComponent(QUERY), signal: AbortSignal.timeout(60000) });
        if (!r.ok) throw new Error(`${url} -> HTTP ${r.status}`);
        const j = await r.json();
        if (!Array.isArray(j.elements) || j.elements.length < 100) throw new Error(`${url} -> only ${j.elements?.length} elements`);
        writeFileSync(cache, JSON.stringify(j));
        return j;
      } catch (e) { last = e; console.error("overpass failed:", String(e)); }
    }
    await new Promise((r) => setTimeout(r, 20000));
  }
  if (existsSync(cache)) { console.error("Overpass unavailable, using the last saved response:", String(last)); return JSON.parse(readFileSync(cache, "utf8")); }
  throw last;
}

// ---- operator normalisation (from brand / operator / network / name only) ----
// Flip to false to count only the full name "ReverSharger" (and set REVER_LOOSE_ALIAS in src/lib/flags.ts)
const REVER_LOOSE_ALIAS = true;
const RULES = [
  [REVER_LOOSE_ALIAS ? /rêver|rever|sharge/i : /r[eê]versharger/i, "ReverSharger"],
  [/pea\s*volta|volta/i, "PEA Volta"],
  [/elex/i, "EleXA"],
  [/^ea\b|ea\s*anywhere/i, "EA Anywhere"],
  [/ptt|pluz/i, "PTT EV Station PluZ"],
  [/evolt|bangchak/i, "EVolt (Bangchak)"],
  [/tesla/i, "Tesla"],
  [/^mg\b|mg\s*super/i, "MG"],
  [/byd/i, "BYD"],
  [/altervim/i, "Altervim"],
  [/ginka/i, "Ginka"],
  [/termfai/i, "Termfai"],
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
    osm: `${e.type}/${e.id}`, ocmId: null, priceNote: null, maxKw: null, sources: ["osm"],
  });
}

// ---- merging other open sources into the OSM base ----
const distM = (a, b) => { const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r; const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2; return 12742000 * Math.asin(Math.sqrt(h)); };
const blank = (src, o) => ({ id: "", name: null, nameEn: null, nameTh: null, operator: null, lat: 0, lng: 0, address: null, connectors: [], points: null, hours: null, payments: [], fee: null, access: null, osm: null, ocmId: null, priceNote: null, maxKw: null, sources: [src], ...o });
const mergeStats = {};
const validPts = (n) => (Number.isInteger(n) && n >= 1 && n <= 20 ? n : null);
const validKw = (n, type) => (typeof n === "number" && n > 0 && n <= 600 && !(AC.has(type) && n > 43) ? n : null);
const addConn = (map, type, kw, count) => {
  const prev = map.get(type);
  if (!prev) map.set(type, { type, kw, count });
  else { prev.kw = Math.max(prev.kw ?? 0, kw ?? 0) || null; prev.count = prev.count !== null && count !== null ? prev.count + count : prev.count ?? count; }
};

/** Merge candidates: within `radius` metres of an existing station (and passing `match`) they only fill missing fields; otherwise they are added. */
function mergeSource(name, cands, { radius = 60, match } = {}) {
  const st = (mergeStats[name] = { candidates: cands.length, matched: 0, added: 0, filledStations: 0, filledFields: 0 });
  for (const cand of cands) {
    let best = null, bestD = radius;
    for (const s of stations) { if (match && !match(s, cand)) continue; const d = distM(s, cand); if (d <= bestD) { best = s; bestD = d; } }
    if (!best) { stations.push(cand); st.added++; continue; }
    st.matched++;
    let filled = 0;
    for (const k of ["name", "nameEn", "nameTh", "operator", "address", "points", "fee", "access", "priceNote", "hours", "maxKw", "osm", "ocmId"]) if (best[k] === null && cand[k] !== null) { best[k] = cand[k]; filled++; }
    if (!best.payments.length && cand.payments.length) { best.payments = cand.payments; filled++; }
    if (!best.connectors.length && cand.connectors.length) { best.connectors = cand.connectors; filled++; }
    else for (const c of best.connectors) { const m = cand.connectors.find((x) => x.type === c.type); if (m) { if (c.kw === null && m.kw !== null) { c.kw = m.kw; filled++; } if (c.count === null && m.count !== null) { c.count = m.count; filled++; } } }
    if (!best.sources.includes(name)) best.sources.push(name);
    if (filled) { st.filledStations++; st.filledFields += filled; }
  }
}

// ---- Open Charge Map (CC BY 4.0), needs OCM_API_KEY in the environment ----
const OCM_TYPES = [[/ccs|combo/i, "CCS2"], [/chademo/i, "CHAdeMO"], [/gb\/t/i, "GBT"], [/type 2/i, "Type2"], [/type 1|j1772/i, "Type1"]];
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
    const type = (OCM_TYPES.find(([re]) => re.test(c.ConnectionType?.Title ?? "")) ?? [])[1];
    if (type) addConn(conns, type, validKw(c.PowerKW, type), Number.isInteger(c.Quantity) && c.Quantity >= 1 && c.Quantity <= 20 ? c.Quantity : null);
  }
  const opRaw = o.OperatorInfo?.Title?.trim();
  const cost = typeof o.UsageCost === "string" ? o.UsageCost.trim() : "";
  return blank("ocm", {
    id: `o${o.ID}`, name: a.Title?.trim() || null, operator: opRaw && !/^\(.*\)$/.test(opRaw) ? operatorOf({ operator: opRaw }) : null,
    lat: +a.Latitude.toFixed(6), lng: +a.Longitude.toFixed(6),
    address: [a.AddressLine1, a.AddressLine2, a.Town, a.StateOrProvince].map((x) => x?.trim()).filter(Boolean).join(" ") || null,
    connectors: [...conns.values()], points: validPts(o.NumberOfPoints),
    fee: /^free$/i.test(cost) ? false : /\d/.test(cost) ? true : null,
    access: /membership/i.test(o.UsageType?.Title ?? "") ? "members" : null,
    ocmId: o.ID, priceNote: /\d|free/i.test(cost) && cost.length <= 120 ? cost : null,
  });
}
const ocmRaw = await fetchOcm();
if (ocmRaw) mergeSource("ocm", ocmRaw.map(ocmStation).filter(Boolean));

// ---- supercharge.info (Tesla Superchargers, status OPEN only) ----
async function loadSupercharge() {
  const cache = DATA_DIR + "supercharge-th.json";
  try {
    const r = await fetch("https://supercharge.info/service/supercharge/allSites", { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(90000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const th = (await r.json()).filter((x) => x.address?.country === "Thailand");
    if (th.length < 10) throw new Error(`only ${th.length} Thai sites`);
    writeFileSync(cache, JSON.stringify(th));
    return th;
  } catch (e) {
    console.error("supercharge.info failed, using cached copy:", String(e));
    return existsSync(cache) ? JSON.parse(readFileSync(cache, "utf8")) : [];
  }
}
function superchargeStation(x) {
  if (x.status !== "OPEN" || typeof x.gps?.latitude !== "number") return null;
  const conns = new Map();
  const ccs = x.plugs?.ccs2 ?? 0;
  if (ccs > 0) addConn(conns, "CCS2", x.powerKilowatt > 0 ? validKw(x.powerKilowatt, "CCS2") : null, validPts(ccs));
  return blank("supercharge", {
    id: `s${x.id}`, name: "Tesla Supercharger", nameEn: x.name ?? null, operator: "Tesla",
    lat: +x.gps.latitude.toFixed(6), lng: +x.gps.longitude.toFixed(6),
    address: [x.address.street, x.address.city].filter(Boolean).join(" ") || null,
    connectors: [...conns.values()], points: validPts(x.stallCount), osm: x.osmId ? `node/${x.osmId}` : null,
  });
}
const sc = (await loadSupercharge()).map(superchargeStation).filter(Boolean);
mergeSource("supercharge", sc, { radius: 100, match: (s, c) => s.operator === "Tesla" || (c.osm && s.osm === c.osm) });

// ---- provincial energy offices, open data (cached CSVs in scripts/data/dgt) ----
function csv(text) {
  const rows = []; let row = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cur); cur = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cur); cur = ""; if (row.some((c) => c.trim())) rows.push(row); row = []; }
    else cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const head = rows.shift().map((h) => h.replace(/^\uFEFF/, "").trim());
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? "").trim()])));
}
const readCsv = (f) => csv(readFileSync(DATA_DIR + "dgt/" + f, "utf8"));
const dgtOperator = (raw, rawFallback = true) => {
  const t = (raw ?? "").split("/").pop().trim();
  if (!t || /^(electric vehicle only|-)$/i.test(t)) return null;
  for (const [re, label] of [...RULES, [/เอ็มจี/, "MG"], [/shell/i, "Shell"]]) if (re.test(t)) return label;
  return rawFallback ? t : null;
};
const dgtHours = (raw) => {
  const t = (raw ?? "").trim();
  if (/^เปิด\s*24\s*ชั่วโมง/.test(t)) return "24/7";
  const m = /(\d{1,2})[:.](\d{2})\s*-\s*(\d{1,2})[:.](\d{2})/.exec(t);
  return m ? `${m[1].padStart(2, "0")}:${m[2]}-${m[3].padStart(2, "0")}:${m[4]}` : null;
};
const inTh = (lat, lng) => lat > 5.5 && lat < 20.6 && lng > 97.3 && lng < 105.7;
const dgtType = (t) => (/chademo/i.test(t) ? "CHAdeMO" : /ccs|css|combo/i.test(t) ? "CCS2" : /ac\s*type\s*2|ประเภท\s*2/i.test(t) ? "Type2" : null);
const kwOf = (t) => { const m = /([0-9]+(?:\.[0-9]+)?)\s*(?:กิโลวัตต์|kw)/i.exec(t); return m ? Number(m[1]) : null; };
const countOf = (t) => { const m = /(?:จำนวน\s*)?(\d+)\s*หัว/.exec(t); return m ? Number(m[1]) : null; };
/** typed connectors go to `connectors`; a kW without a socket type is kept only as the station's `maxKw` */
function dgtPower(parts) {
  const conns = new Map(); let hint = null;
  for (const t of parts) {
    const kw0 = kwOf(t), type = dgtType(t), count = validPts(countOf(t));
    if (type) addConn(conns, type, validKw(kw0, type), count);
    else if (kw0 !== null && validKw(kw0) !== null) hint = Math.max(hint ?? 0, kw0);
  }
  return { connectors: [...conns.values()], maxKw: hint };
}
const dgtCands = [];
// Saraburi: one row per station with a summary such as "AC Type 2 22kW (1 หัว) | CSS2 120kW (2 หัว)"
for (const r of readCsv("saraburi.csv")) {
  const lat = Number(r.Latitude), lng = Number(r.Longitude);
  if (!inTh(lat, lng)) continue;
  const pw = dgtPower((r.Chargers_Summary ?? "").split("|"));
  dgtCands.push(blank("dgt", { id: `d-sb-${r.Station_ID.slice(0, 8)}`, name: r.Station_Name || null, nameTh: r.Station_Name || null, operator: dgtOperator(r.Brand), lat: +lat.toFixed(6), lng: +lng.toFixed(6), address: [r.Amphoe, r.Province].filter(Boolean).join(" ") || null, ...pw }));
}
// Suphanburi: several rows per station (one per connector line), coordinates inside a Google Maps link
{
  const groups = new Map();
  for (const r of readCsv("suphanburi.csv")) {
    const name = r["ชื่อสถานี"]; if (!name) continue;
    const m = /destination=(-?[0-9.]+)%2C%20(-?[0-9.]+)/.exec(r["ตำแหน่งที่ตั้ง"] ?? "");
    const g = groups.get(name) ?? { name, brand: "", lat: null, lng: null, address: "", hours: "", lines: [] };
    if (m && g.lat === null) { g.lat = Number(m[1]); g.lng = Number(m[2]); }
    g.brand ||= r["ประเภทสถานี"]; g.address ||= r["สถานที่ตั้ง"]; g.hours ||= dgtHours(r["เวลาทำการ"]) ?? "";
    g.lines.push(r["ประเภท/จำนวนหัวชาร์จ"] ?? r["ประเภท/จำนวนหัวชาร์จ "] ?? "");
    groups.set(name, g);
  }
  let i = 0;
  for (const g of groups.values()) {
    if (g.lat === null || !inTh(g.lat, g.lng)) continue; // short links without coordinates are skipped
    dgtCands.push(blank("dgt", { id: `d-sp-${++i}`, name: g.name, nameTh: g.name, operator: dgtOperator(g.brand), lat: +g.lat.toFixed(6), lng: +g.lng.toFixed(6), address: g.address || null, hours: g.hours || null, ...dgtPower(g.lines) }));
  }
}
// Nakhon Ratchasima: name, address and coordinates only
for (const r of readCsv("nakhon-ratchasima.csv")) {
  const m = /(-?[0-9.]+)\s*,\s*(-?[0-9.]+)/.exec(r["Lat/Long"] ?? ""); if (!m || !inTh(Number(m[1]), Number(m[2]))) continue;
  dgtCands.push(blank("dgt", { id: `d-nm-${dgtCands.length}`, name: r["ชื่อ"], nameTh: r["ชื่อ"], operator: dgtOperator(r["ชื่อ"], false), lat: +Number(m[1]).toFixed(6), lng: +Number(m[2]).toFixed(6), address: r["ที่อยู่"] || null }));
}
// Trat: one row per charger per survey year; keep the latest year for each place. Socket types are not given.
{
  const year = (r) => Number((/(\d{4})/.exec(r["ปีที่สำรวจ"] ?? "") ?? [])[1] ?? 0);
  const groups = new Map();
  for (const r of readCsv("trat.csv")) {
    const lat = Number(r["ละติจูด"]), lng = Number(r["ลองจิจูด"]); if (!inTh(lat, lng)) continue;
    const k = `${r["ชื่อสถานที่"]}|${lat}|${lng}`;
    const g = groups.get(k) ?? { r, lat, lng, year: 0, rows: [] };
    if (year(r) > g.year) { g.year = year(r); g.rows = []; }
    if (year(r) === g.year) g.rows.push(r);
    groups.set(k, g);
  }
  for (const g of groups.values()) {
    const seen = new Set(), rows = g.rows.filter((r) => { const k = `${r["กำลังไฟฟ้า (กิโลวัตต์)"]}|${r["จำนวนหัวจ่าย (หัว)"]}|${r["ประเภทของการอัดประจุ"]}`; if (seen.has(k)) return false; seen.add(k); return true; });
    const kws = rows.map((r) => validKw(Number(r["กำลังไฟฟ้า (กิโลวัตต์)"]))).filter((x) => x !== null);
    const counts = rows.map((r) => Number(r["จำนวนหัวจ่าย (หัว)"])).filter((n) => Number.isInteger(n) && n > 0);
    dgtCands.push(blank("dgt", { id: `d-tr-${dgtCands.length}`, name: g.r["ชื่อสถานที่"], nameTh: g.r["ชื่อสถานที่"], lat: +g.lat.toFixed(6), lng: +g.lng.toFixed(6), address: [g.r["ตำบล"], g.r["อำเภอ"], g.r["จังหวัด"]].filter(Boolean).join(" ") || null, maxKw: kws.length ? Math.max(...kws) : null, points: validPts(counts.reduce((a, b) => a + b, 0)) }));
  }
}
mergeSource("dgt", dgtCands, { radius: 60 });

// ---- write ----
stations.sort((a, b) => a.id.localeCompare(b.id));
const credits = ["Open Charge Map (CC BY 4.0)", "supercharge.info", "data.go.th (สำนักงานพลังงานจังหวัด)"].filter((c) => (c.startsWith("Open") ? ocmRaw : c.startsWith("super") ? sc.length : dgtCands.length));
const meta = { source: "OpenStreetMap (Overpass API), Open Charge Map, supercharge.info, data.go.th", license: "ODbL; CC BY 4.0; open data", attribution: ["© OpenStreetMap contributors", ...credits].join(", "), credits, merge: mergeStats, ocm: mergeStats.ocm ? { fetched: ocmRaw.length, ...mergeStats.ocm } : null, generated: new Date().toISOString(), osmBase: raw.osm3s?.timestamp_osm_base ?? null, count: stations.length };
mkdirSync(dirname(OUT), { recursive: true });
// one station per line, meta on its own line, so git diffs show real station changes
writeFileSync(OUT, `{"meta":${JSON.stringify(meta)},\n"stations":[\n${stations.map((x) => JSON.stringify(x)).join(",\n")}\n]}\n`);
const cnt = (f) => stations.filter(f).length;
console.log(JSON.stringify({ total: stations.length, skippedPrivate, withKw: cnt((s) => s.connectors.some((c) => c.kw) || s.maxKw), withConnectors: cnt((s) => s.connectors.length), withHours: cnt((s) => s.hours), withPayments: cnt((s) => s.payments.length), withFee: cnt((s) => s.fee !== null), reversharger: cnt((s) => s.operator === "ReverSharger"), merge: mergeStats }, null, 1));
const ops = {}; for (const s of stations) ops[s.operator ?? "(unknown)"] = (ops[s.operator ?? "(unknown)"] ?? 0) + 1;
console.log(Object.entries(ops).sort((a, b) => b[1] - a[1]).slice(0, 25));
