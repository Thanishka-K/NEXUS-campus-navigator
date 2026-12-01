# Campus data schema

The runtime contracts are in `src/types/campus.ts`; the demonstration instance is `src/data/campus.json`.

## Records
- `Building`: stable `id`, name, description, verification/source, and floor IDs.
- `map`: coordinate space/optional CRS, dimensions, verification and source provenance for the illustrative geometry layer.
- `map.buildings`: building ID, schematic polygon footprint, label anchor, and illustrated style.
- `map.landscapeAreas`: named lawn, garden, plaza, or water polygons.
- `map.roads`: non-route campus-drive line strings.
- `map.accessPoints`: entrance/exit labels bound to graph node IDs.
- `Floor`: stable `id`, building, numeric level, name, local plan dimensions, and location IDs.
- `Location`: stable ID, name, category, description, optional building/floor, unique graph node, coordinate-space-tagged position, verification/source, and accessibility metadata.
- `Pathway`: stable ID, endpoint node IDs, illustrative distance, type, availability, provenance/accessibility attributes, and a coordinate-space-tagged `geometry` line. Its first and last geometry points must equal its endpoint node positions.
- `campusBlocks`: Block A–D campus profile records, reported floor counts and floor labels, known uses, department names, and schematic footprints. Their facts are `UNVERIFIED` until checked; footprint coordinates are only an illustrative UI arrangement.
- `departments`: department-to-block statements with source and verification status.
- `faculty`: profile cards with department/designation/subject details, building/floor context, office placeholder descriptions, verification, and provenance. The seed's four names and subject descriptions are fictional; `demoIdentity: true`, `DEMONSTRATION`, and the UI warning prevent them being mistaken for employees. Keep `officeLocationId` absent until a verified graph node exists.
- `facilities`: centrally seeded facility directory placeholders with category, optional building/floor references, a human-readable location label, verification/provenance, optional verified availability, and optional route-node reference. Unknown location must not be represented as a coordinate. A route reference is valid only when that node exists in `locations`.
- `floorPlans`: optional `INDOOR_LOCAL` room polygons and corridor geometry. Five Block C floor-board photos supplied on 2026-12-01 are transcribed in `src/data/blockCFloorPlans.ts`. These are simplified, unverified drawings: room polygons are not measured, and visual corridor guides are not navigation edges. Other floors without a supplied layout continue to show the survey-pending state.
- `CampusDataset`: schema version plus arrays of the above. Version 1.3 migrates older local demo snapshots by adding the new demo directory seed while keeping valid saved campus records.

Coordinate spaces are explicit: `SCHEMATIC`, `INDOOR_LOCAL`, or `WGS84`. The four-block overview and route-demo site plan use separate, schematic coordinates; neither implies geographic positions or surveyed links between Blocks A–D. A future outdoor OSM/Leaflet layer can use WGS84 coordinates and CRS metadata while floor-local coordinates remain separate. Path search consumes pathway graph records; route drawing concatenates selected pathway geometry in travel order and reverses it for reverse traversal. The current route graph is a software demonstration fixture and is not connected to the reported block records.

## Verification values
`VERIFIED` means checked against a cited field survey/source; `DEMONSTRATION` means illustrative sample content; `UNVERIFIED` means a record awaiting validation. Every record carries `source` text. Never change a record to verified without evidence.

## Replacing seed data
Preserve stable IDs and references, update the dataset as one consistent snapshot, run validation, and check graph connectivity. For real survey imports add source/date and coordinate reference system metadata before adding geographic coordinates. See `CAMPUS_SURVEY.md`.
