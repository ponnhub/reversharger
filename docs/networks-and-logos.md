# Networks, logos and data sources

## Network rules
`src/data/networks.json` is the alias map (regex on the operator/brand tag `op`; `nm` only on names that state the network itself). Host-station names (e.g. a PTT petrol station in a provincial list) never set a network. `node scripts/network-report.mjs` prints per-network counts (generated 28 Nov 2026 data, 506 stations):

PluZ 71, Tesla 55, PEA VOLTA 48, EleXA 25, EA Anywhere 20, Termfai 17, ReverSharger 17, EVolt (Bangchak) 16, MG Super Charge 11, Spark EV 9, BYD 7, PT 4, Altervim 4, Charge+ 4, Shell Recharge 3, GWM 3, On-ion 3, Ginka 2, MEA EV 1; 186 unmatched (155 with no operator tag).

Judgement calls: plain "PEA" and Provincial Electricity Authority entries are counted as PEA VOLTA (its only public EV network); operator "OR" (PTT Oil and Retail) as PluZ; Altervim is kept as its own network (not EleXA).

## Logos (public/brands/)
Used only as small circular badges to identify the network (nominative use); trademarks belong to their owners.
- pluz.png: https://evstationpluz.pttor.com/assets/favicon/apple-touch-icon.png (official site)
- elexa.png: EGAT EV site icon, https://egatev.egat.co.th (official site; EleX by EGAT / EleXA)
- pea-volta.png: https://peavoltaev.pea.co.th/wp-content/uploads/2026/02/favicon-500x500.png (official site)
- ea-anywhere.png: https://www.eaanywhere.com/images/apple-touch-icon.png (official site)
- tesla.svg: Wikimedia Commons, File:Tesla_T_symbol.svg (public domain, trademarked)
- evolt.png: https://evolt.co.th/wp-content/uploads/2022/02/logo.svg (official site)
- shell.png: Shell Thailand site apple-touch-icon, https://www.shell.co.th (official site; used for Shell Recharge)
- termfai.png: https://termfai.pea.co.th/assets/apple-touch-icon.png (official PEA Termfai site)
- mea-ev.png: https://www.mea.or.th/assets/images/favicon.ico (official MEA site)
Skipped (generic pin): Spark EV (sparkev.co returns 403 to automated requests), BYD (only a 32 px wordmark favicon, unreadable in a circle), MG (no logo asset on the official page, only a banner), Charge+ and ReverSharger (no official site/logo found), PT, GWM, On-ion, Ginka.

## Station sources checked
Used: OpenStreetMap, Open Charge Map (CC BY 4.0), supercharge.info (Tesla), data.go.th provincial CSVs with explicit open licence.
Not used: operator station maps (PluZ about 989 stations, EA Anywhere about 500, PEA VOLTA about 413, Spark about 300 per their own sites). They are app or script-driven maps with no stated reuse licence or open file; roaming/OCPI feeds are for partners. Nakhon Sawan provincial XLSX files list "License not specified", so they are skipped. Lopburi, Singburi and Nakhon Phanom files have no usable coordinates.
