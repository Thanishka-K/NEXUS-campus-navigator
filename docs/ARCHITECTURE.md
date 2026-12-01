# Architecture

## Runtime shape
The initial deliverable is a Vite React/TypeScript client with a replaceable JSON repository. It is intentionally local-first. A future Express API can implement the same `CampusRepository` interface and persist to PostgreSQL/PostGIS without coupling UI components to storage.

```text
JSON seed + localStorage override
          ↓
 campusService / validation
    ↙          ↓          ↓          ↘
 directory  block data  facilities   assistant
                  ↓
          weighted graph
          Dijkstra / A*
```

The four-block profile data and navigable route fixture are deliberately separate. The A–D overview uses approximate, normalized visual anchors over the project-supplied satellite screenshot; it has no surveyed geometry or edges to the demonstration route graph. `CampusSatelliteMap` reads those screenshot-local anchors from `src/data/campusSatellite.ts`, supports selection, zoom and pan, and opens the selected block record. The bundled crop is `public/campus/satellite-reference.jpg`; its visible source credit is repeated in the UI. `BlockExplorer` reads reported block/floor facts and renders supplied Block C board information as approximate, unverified schematic floor guides; those plans support room lookup and selection but are not connected to routing. Other unsurveyed floors retain their pending state. `FacilityFinder` combines structured known areas, explicit location-pending facility examples and graph-connected route samples; only graph nodes expose directions. `FacultyFinder` reads centralized fictional demo profiles and keeps office routes disabled until an actual route node is attached.

## Boundaries
- `src/data`: centralized seed for block profiles, departments, fictional demo faculty, facility placeholders, known areas, optional floor plans, and the separate route demonstration; no campus facts embedded in components.
- `src/types`: stable IDs and record contracts.
- `src/algorithms`: graph search, independent of React and storage.
- `src/services`: shared data access, validation, routing, and grounded assistant behavior.
- `src/features`: user workflows and presentation.
- `src/theme-tokens.css`: semantic theme, typography, text, surface, control and border tokens applied across the shared app shell and page components.
- `server/` (planned): Express API, input validation, persistence adapter, and server-only Gemini integration.

## Spatial model
The demonstration route fixture contains a site-plan layer: illustrative building footprints, landscaped polygons, road lines, access points, location positions, and pathway polylines share its tagged schematic coordinate space. Dijkstra/A* select graph edges; `findRoute` concatenates their geometry in travel order. The route map draws those exact points and endpoints. Schematic coordinates are never latitude/longitude and have no geographic scale. The separate reported A–D block profiles are not linked to that fixture. A surveyed dataset needs a CRS-aware outdoor layer and explicit graph connections between outdoor entrances and floor-local indoor graphs.

## Trust and security
Seed records use `DEMONSTRATION`. Local browser persistence is device-local and editable, not authoritative or secure. Gemini credentials must only be used by a future server-side endpoint. Assistant retrieval and route calculation stay deterministic and dataset-grounded.

## Scale-up path
Keep repository methods stable; replace JSON/localStorage with Express endpoints and PostgreSQL/PostGIS. Keep IDs stable across imports, validate before writes, record provenance and survey dates, and retain original survey evidence outside the navigational payload.
