# Product decisions (easy to flip)

- Altervim is its own network, not EleXA: `ALTERVIM_AS_ELEXA` in `src/lib/flags.ts`.
- Vehicle chip lives only in the ⋯ menu: `VEHICLE_CHIP_IN_HEADER` in `src/lib/flags.ts`.
- Loose "Rever…/…sharge" OSM operator tags count as ReverSharger (5 stations): `REVER_LOOSE_ALIAS` in `src/lib/flags.ts` and in `scripts/fetch-chargers.mjs`.
- List count "501 of 506": the 5 hidden stations only have CHAdeMO (3) or Schuko (2) sockets, which the default car (BYD Atto 2) can't use. The list shows how many are hidden and a "Show all" action. No station is missing or duplicated, and all have coordinates.
- "Report a missing or wrong station" opens an OpenStreetMap note at the map centre (menu) or the station (detail). Nothing is sent to us.
