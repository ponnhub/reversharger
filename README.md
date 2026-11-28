# ReverSharger / Charge Near Me

EV charger finder for Thailand. Station data comes from OpenStreetMap (`amenity=charging_station`) via the Overpass API, © OpenStreetMap contributors (ODbL). Fields missing in OSM are shown as "Unknown".

- `node scripts/fetch-chargers.mjs` rebuilds `public/data/chargers-th.json` (pass a saved Overpass response file to reuse it).
- `.github/workflows/refresh-data.yml` refreshes the data weekly and redeploys.
