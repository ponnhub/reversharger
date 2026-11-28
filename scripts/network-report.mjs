// Counts stations per canonical network (same rules as src/data/networks.ts). Usage: node scripts/network-report.mjs
import fs from "node:fs";
const nets = JSON.parse(fs.readFileSync("src/data/networks.json", "utf8")).map((n) => ({ ...n, op: new RegExp(n.op, "i"), nm: n.nm ? new RegExp(n.nm, "i") : null }));
const { stations } = JSON.parse(fs.readFileSync("public/data/chargers-th.json", "utf8"));
const networkOf = (c) => {
  if (c.operator) { const n = nets.find((x) => x.op.test(c.operator)); if (n) return n; }
  const names = [c.name, c.nameEn, c.nameTh].filter(Boolean).join(" ");
  return names ? nets.find((x) => x.nm && x.nm.test(names)) ?? null : null;
};
const count = {}, other = {};
for (const s of stations) { const n = networkOf(s); if (n) count[n.name] = (count[n.name] ?? 0) + 1; else { const k = s.operator ?? "(no operator)"; other[k] = (other[k] ?? 0) + 1; } }
const sorted = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]);
console.log("total", stations.length, "\nnetworks:"); for (const [k, v] of sorted(count)) console.log(" ", String(v).padStart(4), k);
const rest = sorted(other); console.log("unmatched:", rest.reduce((a, [, v]) => a + v, 0)); for (const [k, v] of rest.slice(0, 15)) console.log(" ", String(v).padStart(4), k);
