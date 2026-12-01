# Two-person campus survey guide

## Preparation
Agree on stable naming/ID rules and a shared survey sheet. Record consent and avoid personal data. Do not infer room access or accessibility from appearance.

## Current reported block structure
The seed currently stores the project's initial block description as `UNVERIFIED`, with its source text retained. Confirm the block names, counts and labels with campus records before changing verification status.

- **Block A:** MCA is reported here; floor count, official labels, rooms and facilities remain unknown.
- **Block B:** four floors are reported. Ground floor: Principal's and Management cabins. First floor: AIML student area/classrooms. Second floor: laboratories and library. A lift and staircase are reported, but locations and floor access are not mapped. Confirm the official label and use of the remaining floor.
- **Block C:** five floors are reported. Labs serve second, third and fourth years; third-year classrooms are organized by department. AIML/AIDS, ECE and CSE areas are mentioned; exact floor/department/room mapping remains unknown.
- **Block D:** second-year classrooms are reported, grouped by department; floor count and exact assignments are unknown.

The current A–D overview layout is deliberately schematic and has no surveyed inter-block paths. Do not use its visual placement to infer directions.

## Replacing faculty and facility demo records
The `faculty` array currently contains four fictional identities whose office labels and some department/building context are illustrative. Do not treat these names as staff records. Replace them only with institution-approved faculty data; keep `officeLocationId` empty until the office point and connecting pathway have been verified. Facility placeholders in `facilities` are examples for washrooms, drinking water, named labs, first aid, fire equipment, exits and lobby. Confirm existence, building, floor, position and operational status before changing their provenance. Emergency placeholders are not guidance for evacuation or emergency response.

## Field capture
For each building, record official name, entrance(s), floors, public destinations, room labels, opening/access notes, and the evidence source/date. For each corridor/pathway capture endpoints, measured or paced distance, stairs/ramp/lift, width/obstructions where appropriate, and current availability. Sketch each floor with dimensions and room/corridor positions in a consistent local coordinate frame. Capture outdoor GPS only with a stated CRS and adequate accuracy metadata.

## Division of work
Survey lead captures and photographs permitted signage/plans; software lead assigns stable IDs and enters data. Cross-check records together before setting `VERIFIED`. Keep raw evidence separate from the public app dataset.

## Before import
Resolve duplicate IDs, dangling building/floor/node references, units, and route connectivity. Test accessible connections in person with appropriate users/advisors; do not infer accessibility from a lift or ramp label alone. Import a reviewed snapshot and retain a backup.

For each floor, draw room polygons and corridor paths in that floor's own `INDOOR_LOCAL` coordinates. Keep the official floor label, level mapping, source/date and verification status. Add a graph node and connected pathway geometry only after the connection has been walked and measured. A reported place without a surveyed map point should remain in `campusBlocks[].knownAreas` without a route node.
