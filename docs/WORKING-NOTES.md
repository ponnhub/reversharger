# ReverSharger / Charge Near Me – working notes

Work can continue on the Grok box or on the Mac; the repo is the source of truth.

## Stack
TanStack Start (SPA mode) + React + Tailwind v4 + Leaflet. Live: https://ponnhub.github.io/reversharger/

## Run / build
    npm install
    npm run dev
    VITE_BASE=/reversharger/ npm run build:web   # static output in site/

Deploy: push to `main`; `.github/workflows/pages.yml` publishes to GitHub Pages.

## Data
- `scripts/fetch-chargers.mjs` builds `public/data/chargers-th.json`.
- Sources: OpenStreetMap (Overpass, cached fallback in `scripts/data/`), Open Charge Map, supercharge.info, data.go.th provincial CSVs.
- `.github/workflows/refresh-data.yml` runs weekly (Mon) and on demand.
- Open Charge Map key: read only from env `OCM_API_KEY` (repo secret). Never commit it or put it in client code.

## Conventions
- English default, TH/EN toggle. Thai source strings are keys in `src/lib/i18n-en.ts`.
- Unknown values show "Unknown" / "ไม่ระบุ"; never invent data.
- Short plain UI copy, no prompt-like text.
- Theme: Light / Dark / System, stored at `chargeNearMe:v1:theme`; boot script in `src/lib/theme.ts`.
- localStorage prefix: `chargeNearMe:v1:`.
