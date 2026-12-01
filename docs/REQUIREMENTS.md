# CMRIT NEXUS requirements

## Purpose
Provide students, faculty, and visitors a clear way to discover campus places and compute routes, with a maintainable path from labeled demonstration content to surveyed CMRIT data.

## Users and core jobs
- Visitors explore a directory and understand that map positions are illustrative.
- Students search for facilities and request graph-computed routes.
- Administrators review and maintain structured campus records in local demo mode.
- Surveyors collect measurements and evidence to replace demonstration records.

## Functional requirements
1. Landing and dashboard pages link to discovery and navigation.
2. A shared campus service supplies buildings, floors, locations, pathways, search, and validation.
3. The directory supports text and category filters and displays verification status.
4. Routing uses a weighted graph, Dijkstra and A*, reports distance/time/instructions, and applies accessibility and closure constraints.
5. Indoor maps use local coordinate dimensions and floor-specific records; floor links are explicit graph edges.
6. Assistant answers are grounded in the dataset; local mode acknowledges unknowns and routes via the navigation engine.
7. Admin demo mode supports location CRUD, validation, persistence, and JSON export; it is not secure authentication.
8. Every record communicates VERIFIED, DEMONSTRATION, or UNVERIFIED status and its source.
9. Responsive layout, keyboard-accessible controls, and useful empty/error states.

## Nonfunctional requirements
- Runs locally without paid accounts or API keys.
- TypeScript modules separate data, services, algorithms, and UI.
- No invented geographic positions: demo campus view is schematic and has no geographic scale.
- No AI-generated route instructions; the graph is authoritative.
- Dataset can be replaced without editing page components or algorithms.
- Validate imported and edited data before use.

## Acceptance checks
- `npm run dev` starts the application.
- Search results come from the shared dataset.
- A route can be computed across the demonstration building entrance and corridor graph.
- Blocked edges and avoid-stairs preference affect route search.
- Missing API key leaves local directory, routing, and assistant usable.
- Documentation explains replacing the sample data and known limits.
