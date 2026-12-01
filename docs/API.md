# API and service contracts

The current local application calls `campusService` and `navigationService` directly. The planned HTTP boundary should expose:

- `GET /api/campus`: versioned dataset snapshot.
- `GET /api/locations?q=&category=`: filtered locations.
- `POST /api/routes`: `{from, to, algorithm, preferences}` and a structured route or unreachable result.
- `POST /api/assistant`: question and optional route endpoints; server retrieves from campus data and may call Gemini using server-only credentials.
- Admin CRUD endpoints require real server-side authorization before production use.

The assistant API must not accept or return a route that bypasses the navigation engine. Validate request schemas and apply request limits on the server.
