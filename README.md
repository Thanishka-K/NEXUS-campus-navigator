# CMRIT NEXUS

**Navigate Smarter. Explore Better. Experience CMRIT.**

CMRIT NEXUS is a local-first campus discovery and navigation project. This initial release uses an explicitly labeled, replaceable demonstration dataset. Its schematic campus view is not a geographic survey or live positioning system.

## Run after downloading the ZIP (Windows)

1. Install [Node.js 20 or newer](https://nodejs.org/) (npm is included).
2. Open the extracted folder in VS Code. Choose **Terminal → New Terminal**. Run commands from the `cmrit-campus-navigator` folder—the folder that contains `package.json`. If your terminal starts in its parent folder (for example, `javaathani`), first run:

   ```powershell
   cd .\cmrit-campus-navigator
   ```

3. Install the project dependencies:

   ```powershell
   npm install
   ```

4. Start the local website:

   ```powershell
   npm run dev
   ```

5. Open the URL Vite prints in the terminal (usually `http://localhost:5173/`) in Chrome or another browser. VS Code displays the project files; it does not display or start the website by itself. Keep the terminal open while using the site; press **Ctrl+C** to stop it.

No API key, database, or `.env` file is needed for the local demonstration app. If port 5173 is busy, use the alternate local URL printed by Vite.

Optional checks:

```powershell
npm test
npm run build
```

## Implemented pages and behavior

- **Explore**: welcome paths for new students and visitors, a first-day block guide with local progress, data-driven search, and the existing route demonstration.
- **Campus map**: selectable Block A–D overview with reported floors/areas and explicit survey status. Its schematic placement is illustrative; inter-block paths are unavailable until surveyed. The separate graph demonstration still shows ordered routes and animated direction chevrons.
- **Directory**: searchable/filterable locations with source, verification, building/floor, and access details, plus a route-to-place action.
- **Indoor wayfinding**: block and floor record browser, with reusable indoor-plan rendering ready for surveyed geometry. Unmapped floors show a clear survey-pending state. A separate demonstration route map remains available.
- **Facility finder**: searchable facility categories with building/floor filters, map context, and nearest graph routes. Survey-pending placeholders are not plotted or routed; availability is shown only for verified records.
- **Faculty finder**: four explicitly fictional demo profiles with department search, generated monogram avatars, profile details, and illustrative office placeholders. Office navigation remains disabled until a real route node is added.
- **AI assistant**: local dataset-grounded lookup and route answers using the navigation service; requests for unconnected block routes or unverified accessible paths are declined.
- **Themes**: a local light/dark appearance switch powered by shared semantic surface, typography, text, control, border, and accent tokens.

Sidebar pages have distinct direct URLs (`/explore`, `/map`, `/directory`, `/indoor`, `/assistant`, `/facilities`, `/faculty`), survive refresh, and follow browser back/forward. Routing applies graph constraints and returns ordered node IDs plus selected edge geometry; the route line and chevrons follow those stored shapes exactly.

The admin CRUD interface, Gemini server integration, Express/PostgreSQL adapter, surveyed campus/floor geometry, and secure admin accounts remain roadmap items. Local browser storage support exists in the campus service, but no admin UI currently edits it. See [known limitations](docs/LIMITATIONS.md).

## Architecture and project guide

- [Requirements](docs/REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Data schema and replacement](docs/DATA_SCHEMA.md)
- [Survey guide](docs/CAMPUS_SURVEY.md)
- [Routing algorithms](docs/ALGORITHMS.md)
- [API boundary](docs/API.md)
- [Roadmap](docs/ROADMAP.md)
- [Testing](docs/TESTING.md)
- [Known limitations](docs/LIMITATIONS.md)

## Replace demonstration records

Edit the single dataset at `src/data/campus.json`; keep stable IDs and all references consistent. Use `DEMONSTRATION` during development. Set `VERIFIED` only after recording a reliable survey or authoritative source. Building footprints, landscape, roads, access points, node positions, and pathway geometry are centralized in the dataset. The current map coordinate space is schematic, never latitude/longitude. Run validation and route tests after replacement. See the data schema and survey guide above.

## Security and privacy

No account or location tracking is implemented. Local browser persistence is not secure authentication. Never put a Gemini key in frontend code; add Gemini only behind a server-side endpoint with server-held secrets, input limits, and dataset retrieval.
