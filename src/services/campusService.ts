import seed from '../data/campus.json';
import { blockCFloorPlans } from '../data/blockCFloorPlans';
import type { CampusBlock, CampusDataset, Location } from '../types/campus';
const STORAGE_KEY = 'cmrit-nexus-campus-v1';
export function validateDataset(data: CampusDataset): string[] {
  const errors: string[] = [], ids = new Set<string>();
  for (const item of [...data.buildings, ...data.floors, ...data.locations, ...data.pathways]) { if (ids.has(item.id)) errors.push(`Duplicate ID: ${item.id}`); ids.add(item.id); }
  const nodeIds = data.locations.map(x => x.nodeId), nodes = new Set(nodeIds);
  if (nodes.size !== nodeIds.length) errors.push('Location node IDs must be unique');
  if (!data.map.source || !data.map.verification) errors.push('Map geometry is missing verification provenance');
  if (!(data.map.width > 0 && data.map.height > 0)) errors.push('Map dimensions must be positive');
  const near = (a: number, b: number) => Math.abs(a - b) < 0.001;
  for (const location of data.locations) {
    if (!Number.isFinite(location.position.x) || !Number.isFinite(location.position.y)) errors.push(`Location ${location.id} has invalid map coordinates`);
    if (location.position.space !== data.map.coordinateSpace) errors.push(`Location ${location.id} uses a coordinate space different from the demonstration map`);
    if (!location.source || !location.verification) errors.push(`Location ${location.id} is missing provenance metadata`);
  }
  for (const edge of data.pathways) {
    const from = data.locations.find(location => location.nodeId === edge.from), to = data.locations.find(location => location.nodeId === edge.to);
    if (!from || !to) errors.push(`Pathway ${edge.id} has an unknown endpoint`);
    if (!(edge.meters >= 0)) errors.push(`Pathway ${edge.id} has invalid distance`);
    if (edge.geometry.length < 2) errors.push(`Pathway ${edge.id} needs route geometry`);
    if (edge.geometry.some(point => point.space !== data.map.coordinateSpace || !Number.isFinite(point.x) || !Number.isFinite(point.y))) errors.push(`Pathway ${edge.id} geometry uses an incompatible coordinate space`);
    if (from?.position.space !== data.map.coordinateSpace || to?.position.space !== data.map.coordinateSpace) errors.push(`Pathway ${edge.id} endpoint coordinate space does not match the map`);
    const first = edge.geometry[0], last = edge.geometry.at(-1);
    if (from && first && (!near(first.x, from.position.x) || !near(first.y, from.position.y))) errors.push(`Pathway ${edge.id} geometry does not start at ${from.name}`);
    if (to && last && (!near(last.x, to.position.x) || !near(last.y, to.position.y))) errors.push(`Pathway ${edge.id} geometry does not end at ${to.name}`);
  }
  for (const feature of data.map.buildings) if (!data.buildings.some(building => building.id === feature.buildingId) || feature.footprint.length < 3 || [...feature.footprint, feature.labelPosition].some(point => point.space !== data.map.coordinateSpace)) errors.push(`Map building ${feature.buildingId} has invalid footprint or reference`);
  for (const area of data.map.landscapeAreas) if (area.shape.length < 3) errors.push(`Landscape area ${area.id} needs a polygon`);
  for (const road of data.map.roads) if (road.geometry.length < 2 || road.geometry.some(point => point.space !== data.map.coordinateSpace)) errors.push(`Map road ${road.id} has invalid geometry`);
  for (const access of data.map.accessPoints) if (!nodes.has(access.nodeId)) errors.push(`Access point ${access.name} has an unknown route node`);
  for (const floor of data.floors) if (!data.buildings.some(b => b.id === floor.buildingId)) errors.push(`Floor ${floor.id} has an unknown building`);
  const blockIds = new Set<string>();
  for (const block of data.campusBlocks ?? []) {
    if (blockIds.has(block.id)) errors.push(`Duplicate campus block ID: ${block.id}`);
    blockIds.add(block.id);
    if (!block.name || !block.source || !block.verification) errors.push(`Campus block ${block.code} is missing provenance metadata`);
    if (block.mapFootprint.length < 3 || block.mapFootprint.some(point => point.space !== data.map.coordinateSpace || !Number.isFinite(point.x) || !Number.isFinite(point.y))) errors.push(`Campus block ${block.code} has invalid schematic geometry`);
    const floorIds = new Set(block.floors.map(floor => floor.id));
    for (const area of block.knownAreas) if (!area.source || !area.verification || (area.floorId && !floorIds.has(area.floorId))) errors.push(`Campus block ${block.code} has an area with invalid provenance or floor reference`);
  }
  for (const department of data.departments ?? []) if (department.knownBlockIds.some(id => !blockIds.has(id))) errors.push(`Department ${department.name} references an unknown campus block`);
  const facultyIds = new Set<string>();
  for (const profile of data.faculty ?? []) {
    if (facultyIds.has(profile.id)) errors.push(`Duplicate faculty ID: ${profile.id}`);
    facultyIds.add(profile.id);
    if (!profile.name || !profile.source || !profile.verification) errors.push(`Faculty profile ${profile.id} is missing provenance metadata`);
    if (profile.departmentId && !(data.departments ?? []).some(department => department.id === profile.departmentId)) errors.push(`Faculty profile ${profile.id} references an unknown department`);
    if (profile.floorId && !(data.campusBlocks ?? []).some(block => block.floors.some(floor => floor.id === profile.floorId)) && !data.floors.some(floor => floor.id === profile.floorId)) errors.push(`Faculty profile ${profile.id} references an unknown floor`);
    if (profile.officeLocationId && !data.locations.some(location => location.id === profile.officeLocationId)) errors.push(`Faculty profile ${profile.id} references an unknown office location`);
  }
  const facilityIds = new Set<string>();
  for (const facility of data.facilities ?? []) {
    if (facilityIds.has(facility.id)) errors.push(`Duplicate facility ID: ${facility.id}`);
    facilityIds.add(facility.id);
    if (!facility.name || !facility.locationLabel || !facility.source || !facility.verification) errors.push(`Facility ${facility.id} is missing location or provenance metadata`);
    if (facility.buildingId && !blockIds.has(facility.buildingId) && !data.buildings.some(building => building.id === facility.buildingId)) errors.push(`Facility ${facility.id} references an unknown building`);
    if (facility.floorId && !(data.campusBlocks ?? []).some(block => block.floors.some(floor => floor.id === facility.floorId)) && !data.floors.some(floor => floor.id === facility.floorId)) errors.push(`Facility ${facility.id} references an unknown floor`);
    if (facility.routeLocationId && !data.locations.some(location => location.id === facility.routeLocationId)) errors.push(`Facility ${facility.id} references an unknown route location`);
    if (facility.availability && facility.verification !== 'VERIFIED') errors.push(`Facility ${facility.id} cannot have unverified availability status`);
  }
  for (const plan of data.floorPlans ?? []) {
    if (!data.floors.some(floor => floor.id === plan.floorId) && !(data.campusBlocks ?? []).some(block => block.floors.some(floor => floor.id === plan.floorId))) errors.push(`Floor plan ${plan.floorId} references an unknown floor`);
    if (!(plan.width > 0 && plan.height > 0) || !plan.source || !plan.verification) errors.push(`Floor plan ${plan.floorId} has invalid dimensions or provenance`);
    for (const room of plan.rooms) if (room.shape.length < 3 || room.shape.some(point => point.space !== 'INDOOR_LOCAL') || !room.source || !room.verification) errors.push(`Floor plan room ${room.id} has invalid geometry or provenance`);
    for (const corridor of plan.corridors) if (corridor.geometry.length < 2 || corridor.geometry.some(point => point.space !== 'INDOOR_LOCAL') || !corridor.source || !corridor.verification) errors.push(`Floor plan corridor ${corridor.id} has invalid geometry or provenance`);
  }
  return errors;
}
export interface FacilityFilters { query?: string; category?: string; blockId?: string; floorId?: string; }
export interface FacilityResult { id: string; name: string; category: string; description: string; buildingName: string; buildingId?: string; floorId?: string; floorName?: string; locationLabel: string; verification: string; availability?: 'OPEN' | 'CLOSED'; routeLocationId?: string; canOpenBlock?: boolean; }
export const campusService = {
  getDataset(): CampusDataset { try { const raw = localStorage.getItem(STORAGE_KEY); if (raw) { const parsed = JSON.parse(raw) as CampusDataset; if (!validateDataset(parsed).length) { if (parsed.schemaVersion !== seed.schemaVersion) { const migrated = { ...parsed, schemaVersion: seed.schemaVersion, faculty: parsed.faculty?.length ? parsed.faculty : (seed.faculty as CampusDataset['faculty']), facilities: parsed.facilities ?? (seed.facilities as CampusDataset['facilities']), floorPlans: [...(parsed.floorPlans ?? []), ...blockCFloorPlans.filter(plan => !(parsed.floorPlans ?? []).some(existing => existing.floorId === plan.floorId))] }; if (!validateDataset(migrated).length) { localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated)); return migrated; } } else if (blockCFloorPlans.some(seedPlan => !(parsed.floorPlans ?? []).some(existing => existing.floorId === seedPlan.floorId))) return { ...parsed, floorPlans: [...(parsed.floorPlans ?? []), ...blockCFloorPlans.filter(seedPlan => !(parsed.floorPlans ?? []).some(existing => existing.floorId === seedPlan.floorId))] }; else return parsed; } } } catch { /* fall through to seed */ } return { ...seed as CampusDataset, floorPlans: [...(seed.floorPlans ?? []), ...blockCFloorPlans] }; },
  saveDataset(data: CampusDataset) { const errors = validateDataset(data); if (errors.length) throw new Error(errors.join('; ')); localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); },
  search(query: string, category = 'All'): Location[] { const q = query.trim().toLowerCase(); return this.getDataset().locations.filter(x => (category === 'All' || x.category === category) && (!q || `${x.name} ${x.description} ${x.category}`.toLowerCase().includes(q))); },
  searchFaculty(query: string, dataset?: CampusDataset) { const source = dataset ?? campusService.getDataset(), q = query.trim().toLowerCase(); return (source.faculty ?? []).filter(profile => { const department = source.departments?.find(item => item.id === profile.departmentId)?.name ?? ''; return !q || `${profile.name} ${profile.departmentId ?? ''} ${department} ${profile.designation ?? ''} ${profile.specialization ?? ''}`.toLowerCase().includes(q); }); },
  searchFacilities(filters: FacilityFilters = {}): FacilityResult[] {
    const data = this.getDataset(), q = (filters.query ?? '').trim().toLowerCase();
    const navigable: FacilityResult[] = data.locations.filter(item => item.category !== 'Other').map(item => {
      const buildingName = data.buildings.find(building => building.id === item.buildingId)?.name ?? 'Demonstration campus';
      const floorName = data.floors.find(floor => floor.id === item.floorId)?.name;
      return { id: item.id, name: item.name, category: item.category, description: item.description, buildingName, buildingId: item.buildingId, floorId: item.floorId, floorName, locationLabel: [buildingName, floorName].filter(Boolean).join(' · ') || 'Demonstration campus · floor not specified', verification: item.verification, routeLocationId: item.id };
    });
    const known: FacilityResult[] = (data.campusBlocks ?? []).flatMap((block: CampusBlock) => block.knownAreas.map((area, index) => {
      const floorName = block.floors.find(floor => floor.id === area.floorId)?.label;
      return { id: `${block.id}-${index}`, name: area.name, category: area.category, description: area.details, buildingName: block.name, buildingId: block.id, floorId: area.floorId, floorName, locationLabel: [block.name, floorName].filter(Boolean).join(' · ') + (floorName ? '' : ' · floor pending survey'), verification: area.verification, canOpenBlock: true };
    }));
    const seeded: FacilityResult[] = (data.facilities ?? []).map(record => {
      const block = (data.campusBlocks ?? []).find(item => item.id === record.buildingId);
      const building = data.buildings.find(item => item.id === record.buildingId);
      const floorName = block?.floors.find(floor => floor.id === record.floorId)?.label ?? data.floors.find(floor => floor.id === record.floorId)?.name;
      return { id: record.id, name: record.name, category: record.category, description: record.description, buildingName: block?.name ?? building?.name ?? 'Location pending survey', buildingId: record.buildingId, floorId: record.floorId, floorName, locationLabel: record.locationLabel, verification: record.verification, availability: record.verification === 'VERIFIED' ? record.availability : undefined, routeLocationId: record.routeLocationId, canOpenBlock: Boolean(block) };
    });
    return [...navigable, ...known, ...seeded].filter(item =>
      (!q || `${item.name} ${item.category} ${item.description} ${item.buildingName} ${item.floorName ?? ''} ${item.locationLabel}`.toLowerCase().includes(q)) &&
      (!filters.category || filters.category === 'All' || item.category === filters.category) &&
      (!filters.blockId || (filters.blockId === '__unassigned__' ? !item.buildingId : item.buildingId === filters.blockId)) &&
      (!filters.floorId || (filters.floorId === '__unassigned__' ? !item.floorId : item.floorId === filters.floorId)));
  },
  findNearestFacility(fromLocationId: string, category: string) {
    const data = this.getDataset();
    return this.searchFacilities({ category }).filter(item => item.routeLocationId).map(item => ({ facility: item, route: requireRoute(data, fromLocationId, item.routeLocationId!) })).filter((item): item is { facility: FacilityResult; route: NonNullable<typeof item.route> } => Boolean(item.route)).sort((a, b) => a.route.meters - b.route.meters);
  },
  getLocation(id: string) { return this.getDataset().locations.find(x => x.id === id); },
};
function requireRoute(data: CampusDataset, fromId: string, toId: string) { return importRoute(data, fromId, toId); }
import { findRoute as importRoute } from './navigationService';
