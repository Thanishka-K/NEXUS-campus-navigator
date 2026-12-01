# Implementation roadmap

## Completed foundation

- Centralized, validated demonstration dataset and modular campus service.
- Separate browser-routed Explore, Map, Directory, Indoor, and Assistant pages.
- Dijkstra/A* routing with pathway geometry, accessibility filters, and an interactive illustrated site plan.
- Map pan/zoom, building and place selection, route overlays, access-point markers, and floor opening.
- Automated route/data/page tests.

## Next phases

1. Collect and review verified CMRIT building footprints, pathway geometry, distances, and floor plans.
2. Add a CRS-aware outdoor layer (for example Leaflet with surveyed OSM-compatible data) while keeping indoor local frames separate.
3. Add route turn instructions and field-check route length/accessibility against surveyed edges.
4. Implement authenticated admin CRUD, server-side Gemini integration, Express/PostgreSQL persistence, and deployment hardening.

All current map geometry is explicitly demonstration content; real data collection and verified outdoor/indoor layer integration remain necessary before operational campus use.
