# ReverSharger / Charge Near Me

EV charger finder for Thailand. Station data comes from OpenStreetMap (`amenity=charging_station`) via the Overpass API, © OpenStreetMap contributors (ODbL), merged with Open Charge Map (CC BY 4.0) when `OCM_API_KEY` is set (env var only). Fields missing in OSM are shown as "Unknown".

- `node scripts/fetch-chargers.mjs` rebuilds `public/data/chargers-th.json` (pass a saved Overpass response file to reuse it).
- `.github/workflows/refresh-data.yml` refreshes the data weekly and redeploys.

Sources merged by the fetch script: OpenStreetMap (base), Open Charge Map (needs `OCM_API_KEY`), supercharge.info (open Thai Superchargers; cached copy in `scripts/data/`), and provincial energy office open data from data.go.th (CSV copies in `scripts/data/dgt/`).
