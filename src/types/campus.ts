export type Verification = 'VERIFIED' | 'DEMONSTRATION' | 'UNVERIFIED';
export type Category = 'Academic' | 'Department' | 'Laboratory' | 'Library' | 'Dining' | 'Administration' | 'Seminar' | 'Washroom' | 'Drinking water' | 'Lift' | 'Staircase' | 'Ramp' | 'Lobby' | 'Emergency' | 'First aid' | 'Other';
export type CoordinateSpace = 'SCHEMATIC' | 'INDOOR_LOCAL' | 'WGS84';
export type Position = { space: CoordinateSpace; x: number; y: number };
export type Polygon = Position[];
export interface Building { id: string; name: string; description: string; floorIds: string[]; verification: Verification; source: string; }
export interface Floor { id: string; buildingId: string; level: number; name: string; width: number; height: number; locationIds: string[]; verification: Verification; source: string; }
export interface Location { id: string; name: string; category: Category; description: string; buildingId?: string; floorId?: string; nodeId: string; position: Position; verification: Verification; source: string; accessibility: { stepFree: boolean | null; notes: string }; }
export interface Pathway { id: string; from: string; to: string; meters: number; type: 'CORRIDOR' | 'OUTDOOR' | 'STAIRS' | 'RAMP' | 'LIFT'; availability: 'OPEN' | 'BLOCKED'; verification: Verification; source: string; geometry: Position[]; accessibility: { stepFree: boolean | null; widthM?: number }; }
export interface MapBuilding { buildingId: string; footprint: Polygon; labelPosition: Position; style: 'ACADEMIC' | 'LEARNING' | 'FACILITY'; }
export interface LandscapeArea { id: string; name: string; kind: 'LAWN' | 'GARDEN' | 'PLAZA' | 'WATER'; shape: Polygon; }
export interface MapRoad { id: string; name: string; geometry: Position[]; }
export interface AccessPoint { nodeId: string; name: string; kind: 'ENTRANCE' | 'EXIT'; }
export interface CampusMapData { coordinateSpace: CoordinateSpace; crs?: string; verification: Verification; source: string; width: number; height: number; accessPoints: AccessPoint[]; buildings: MapBuilding[]; landscapeAreas: LandscapeArea[]; roads: MapRoad[]; }
export interface CampusBlockFloor { id: string; label: string; level: number | null; knownUses: string[]; verification: Verification; source: string; }
export interface CampusBlock { id: string; code: 'A' | 'B' | 'C' | 'D'; name: string; description: string; floorCount: number | null; floors: CampusBlockFloor[]; departments: string[]; knownAreas: { name: string; category: Category; floorId?: string; details: string; verification: Verification; source: string }[]; verification: Verification; source: string; mapFootprint: Polygon; labelPosition: Position; }
export interface DepartmentRecord { id: string; name: string; knownBlockIds: string[]; notes: string; verification: Verification; source: string; }
export interface FacultyProfile { id: string; name: string; departmentId?: string; designation?: string; specialization?: string; buildingId?: string; floorId?: string; officeLocationId?: string; officeLabel?: string; officeDetails?: string; profileDetails?: string; demoIdentity?: boolean; photoUrl?: string; availability?: string; verification: Verification; source: string; }
export interface FacilityRecord { id: string; name: string; category: Category; description: string; buildingId?: string; floorId?: string; locationLabel: string; verification: Verification; source: string; availability?: 'OPEN' | 'CLOSED'; routeLocationId?: string; }
export interface FloorPlan { floorId: string; width: number; height: number; coordinateSpace: 'INDOOR_LOCAL'; rooms: { id: string; name: string; category: Category; shape: Polygon; departmentId?: string; details?: string; verification: Verification; source: string }[]; corridors: { id: string; geometry: Position[]; verification: Verification; source: string }[]; verification: Verification; source: string; }
export interface CampusDataset { schemaVersion: string; map: CampusMapData; buildings: Building[]; floors: Floor[]; locations: Location[]; pathways: Pathway[]; campusBlocks?: CampusBlock[]; departments?: DepartmentRecord[]; faculty?: FacultyProfile[]; facilities?: FacilityRecord[]; floorPlans?: FloorPlan[]; }
export type RoutePoint = Position;
export interface RouteStep { fromName: string; toName: string; pathwayType: Pathway['type']; meters: number; floorTransition: boolean; instruction: string; }
export interface RouteResult { nodeIds: string[]; points: RoutePoint[]; edges: Pathway[]; meters: number; minutes: number; steps: RouteStep[]; }
