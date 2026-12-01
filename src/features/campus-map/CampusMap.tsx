import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent, type PointerEvent as ReactPointerEvent, type WheelEvent } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import type { Building, CampusDataset, LandscapeArea, MapBuilding, Position, RouteResult } from '../../types/campus';
import { routeGeometryPath } from './routeGeometry';
import { campusIllustrativeTrees } from './illustrativeGreenery';
import './campus-map.css';

type Props = {
  data: CampusDataset;
  route: RouteResult | null;
  selectedBuildingId: string | null;
  selectedLocationId: string | null;
  onBuildingSelect: (id: string) => void;
  onBuildingOpen: (id: string) => void;
  onLocationSelect: (id: string) => void;
  focusTarget?: { kind: 'building' | 'location'; id: string; revision: number } | null;
  showGreenery?: boolean;
};

type View = { scale: number; x: number; y: number };
const pointsString = (points: Position[]) => points.map(point => `${point.x},${point.y}`).join(' ');
const insetFootprint = (points: Position[], ratio: number) => {
  const cx = points.reduce((sum, point) => sum + point.x, 0) / points.length;
  const cy = points.reduce((sum, point) => sum + point.y, 0) / points.length;
  return points.map(point => ({ ...point, x: cx + (point.x - cx) * ratio, y: cy + (point.y - cy) * ratio }));
};

function Landscape({ area }: { area: LandscapeArea }) {
  return <g className={`map-landscape ${area.kind.toLowerCase()}`} aria-label={area.name}>
    <polygon points={pointsString(area.shape)}/>
    {area.kind === 'GARDEN' && <><path d={`M${area.shape[0]!.x + 22} ${area.shape[0]!.y + 25} q28 -12 55 4 t58 0`} className="garden-bed"/><circle cx={area.shape[2]!.x - 30} cy={area.shape[2]!.y - 24} r="8" className="tree-canopy"/><circle cx={area.shape[2]!.x - 30} cy={area.shape[2]!.y - 24} r="3" className="tree-core"/><circle cx={area.shape[0]!.x + 45} cy={area.shape[0]!.y + 78} r="7" className="tree-canopy"/></>}
    <text x={area.shape.reduce((sum, point) => sum + point.x, 0) / area.shape.length} y={area.shape.reduce((sum, point) => sum + point.y, 0) / area.shape.length} className="landscape-label">{area.name.toUpperCase()}</text>
  </g>;
}

function Building({ feature, building, selected, onSelect, onOpen }: { feature: MapBuilding; building: Building; selected: boolean; onSelect: () => void; onOpen: () => void }) {
  const inset = insetFootprint(feature.footprint, .88);
  const select = (event: ReactPointerEvent<SVGPolygonElement> | ReactMouseEvent<SVGPolygonElement>) => { event.stopPropagation(); onSelect(); };
  return <g className={`map-building ${feature.style.toLowerCase()} ${selected ? 'is-selected' : ''}`} role="button" tabIndex={0} aria-label={`Select ${building.name}`} data-map-feature="building" onPointerDown={event => { event.stopPropagation(); onSelect(); }} onClick={event => { event.stopPropagation(); onSelect(); }} onDoubleClick={event => { event.stopPropagation(); onOpen(); }} onKeyDown={event => { if (event.key === 'Enter') onSelect(); if (event.key === ' ') { event.preventDefault(); onOpen(); } }}>
    <polygon points={pointsString(feature.footprint)} className="building-shadow"/>
    <polygon points={pointsString(feature.footprint)} className="building-roof" onPointerDown={select} onClick={select}/>
    <polygon points={pointsString(inset)} className="building-inner"/>
    <path d={`M${inset[0]!.x} ${inset[0]!.y} L${inset[2]!.x} ${inset[2]!.y} M${inset[3]!.x} ${inset[3]!.y} L${inset[5]!.x} ${inset[5]!.y}`} className="building-seam"/>
    <text x={feature.labelPosition.x} y={feature.labelPosition.y - 5} className="building-name">{building.name}</text>
    <text x={feature.labelPosition.x} y={feature.labelPosition.y + 13} className="building-subtitle">DEMONSTRATION BUILDING</text>
    <title>{building.name} — {building.description}</title>
  </g>;
}

export function CampusMap({ data, route, selectedBuildingId, selectedLocationId, onBuildingSelect, onBuildingOpen, onLocationSelect, focusTarget, showGreenery = true }: Props) {
  const [view, setView] = useState<View>({ scale: 1, x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ pointerId: number; x: number; y: number; originX: number; originY: number } | null>(null);
  const buildingById = new Map(data.buildings.map(building => [building.id, building]));
  const locationByNode = new Map(data.locations.map(location => [location.nodeId, location]));
  useEffect(() => {
    if (!focusTarget) return;
    const location = focusTarget.kind === 'location' ? data.locations.find(item => item.id === focusTarget.id) : undefined;
    const buildingFeature = data.map.buildings.find(item => item.buildingId === (focusTarget.kind === 'building' ? focusTarget.id : location?.buildingId));
    const center = location?.position ?? (buildingFeature ? { space: data.map.coordinateSpace, x: buildingFeature.footprint.reduce((sum, point) => sum + point.x, 0) / buildingFeature.footprint.length, y: buildingFeature.footprint.reduce((sum, point) => sum + point.y, 0) / buildingFeature.footprint.length } : undefined);
    if (center) { const scale = location ? 1.55 : 1.35; setView({ scale, x: data.map.width / 2 - center.x * scale, y: data.map.height / 2 - center.y * scale }); }
  }, [focusTarget?.revision, focusTarget?.id, data]);
  const selectLocation = (locationId: string) => {
    onLocationSelect(locationId);
  };

  const zoomAt = (nextScale: number, clientX?: number, clientY?: number) => {
    const scale = Math.min(2.7, Math.max(.72, nextScale));
    if (clientX === undefined || clientY === undefined || !svgRef.current) { setView(current => ({ ...current, scale })); return; }
    const rect = svgRef.current.getBoundingClientRect();
    const px = (clientX - rect.left) * data.map.width / rect.width;
    const py = (clientY - rect.top) * data.map.height / rect.height;
    setView(current => ({ scale, x: px - (px - current.x) * scale / current.scale, y: py - (py - current.y) * scale / current.scale }));
  };
  const handleWheel = (event: WheelEvent<HTMLDivElement>) => { event.preventDefault(); zoomAt(view.scale * (event.deltaY < 0 ? 1.12 : .89), event.clientX, event.clientY); };
  const handlePointerDown = (event: PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0 || (event.target as Element).closest('[data-map-feature]')) return;
    const rect = event.currentTarget.getBoundingClientRect();
    drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, originX: view.x, originY: view.y };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.dataset.unitsX = String(data.map.width / rect.width);
    event.currentTarget.dataset.unitsY = String(data.map.height / rect.height);
  };
  const handlePointerMove = (event: PointerEvent<SVGSVGElement>) => {
    if (!drag.current || drag.current.pointerId !== event.pointerId) return;
    const unitsX = Number(event.currentTarget.dataset.unitsX), unitsY = Number(event.currentTarget.dataset.unitsY);
    setView(current => ({ ...current, x: drag.current!.originX + (event.clientX - drag.current!.x) * unitsX, y: drag.current!.originY + (event.clientY - drag.current!.y) * unitsY }));
  };
  const handlePointerEnd = (event: PointerEvent<SVGSVGElement>) => { drag.current = null; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); };
  const routePoints = route?.points ?? [];

  return <div className="campus-map-shell" onWheel={handleWheel}>
    <svg ref={svgRef} viewBox={`0 0 ${data.map.width} ${data.map.height}`} className="campus-map-svg" role="img" aria-label="Interactive illustrated demonstration campus map" onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerEnd} onPointerCancel={handlePointerEnd}>
      <defs>
        <pattern id="campus-paper" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".8" fill="#cbd7d1" opacity=".55"/></pattern>
        <pattern id="roof-lines" width="13" height="13" patternUnits="userSpaceOnUse"><path d="M0 13 13 0" stroke="#617c84" strokeWidth=".7" opacity=".11"/></pattern>
        <filter id="route-shadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#073955" floodOpacity=".33"/></filter>
      </defs>
      <rect width={data.map.width} height={data.map.height} fill="#e8eee9"/><rect width={data.map.width} height={data.map.height} fill="url(#campus-paper)"/>
      <g transform={`translate(${view.x} ${view.y}) scale(${view.scale})`} className="map-world">
        {data.map.landscapeAreas.map(area => <Landscape key={area.id} area={area}/>)}
        {showGreenery && <g className="illustrative-greenery" aria-hidden="true">
          {campusIllustrativeTrees.map((tree, index) => <g key={`tree-${index}`} className={`illustrative-tree tone-${tree.tone}`} transform={`translate(${tree.x} ${tree.y}) scale(${tree.size})`}>
            <ellipse className="tree-shadow" cx="1" cy="5" rx="13" ry="7"/>
            <circle className="tree-canopy-back" cx="-5" cy="-2" r="9"/><circle className="tree-canopy" cx="3" cy="-4" r="10"/><circle className="tree-canopy-front" cx="0" cy="1" r="8"/>
            <circle className="tree-core" cx="2" cy="-6" r="2.5"/>
          </g>)}
        </g>}
        {data.map.roads.map(road => <g key={road.id} className="map-road"><polyline points={pointsString(road.geometry)}/><polyline points={pointsString(road.geometry)} className="road-center"/><text className="road-label" x={road.geometry[Math.floor(road.geometry.length / 2)]!.x} y={road.geometry[Math.floor(road.geometry.length / 2)]!.y - 12}>{road.name.toUpperCase()}</text></g>)}
        {data.pathways.map(pathway => <g key={pathway.id} className={`pedestrian-path ${pathway.type.toLowerCase()} ${pathway.availability.toLowerCase()}`}>
          <polyline points={pointsString(pathway.geometry)} className="path-edge-shadow"/><polyline points={pointsString(pathway.geometry)} className="path-edge"/><polyline points={pointsString(pathway.geometry)} className="path-centerline"/>
          <title>{pathway.type.toLowerCase()} · {pathway.meters} illustrative metres</title>
        </g>)}
        {data.map.buildings.map(feature => { const building = buildingById.get(feature.buildingId); return building ? <Building key={feature.buildingId} feature={feature} building={building} selected={selectedBuildingId === building.id} onSelect={() => onBuildingSelect(building.id)} onOpen={() => onBuildingOpen(building.id)}/> : null; })}
        {data.map.accessPoints.map(access => { const place = locationByNode.get(access.nodeId); if (!place) return null; const selectAccess = (event: ReactPointerEvent<SVGElement> | ReactMouseEvent<SVGElement>) => { event.stopPropagation(); selectLocation(place.id); }; return <g key={access.nodeId} className={`access-marker ${access.kind.toLowerCase()}`} data-map-feature="access" role="button" tabIndex={0} aria-label={`${access.kind.toLowerCase()}: ${access.name}`} onPointerDown={selectAccess} onClick={selectAccess}>
          <circle cx={place.position.x} cy={place.position.y} r="13" onPointerDown={selectAccess} onClick={selectAccess}/><path d={`M${place.position.x} ${place.position.y - 7} l7 7 -7 7 -7 -7z`} onPointerDown={selectAccess} onClick={selectAccess}/><text x={place.position.x} y={place.position.y + 27}>{access.kind}</text>
        </g>; })}
        {data.locations.filter(location => !data.map.accessPoints.some(access => access.nodeId === location.nodeId)).map(location => { const selectPlace = (event: ReactPointerEvent<SVGElement> | ReactMouseEvent<SVGElement>) => { event.stopPropagation(); selectLocation(location.id); }; return <g key={location.id} className={`campus-place ${selectedLocationId === location.id ? 'selected' : ''}`} data-map-feature="location" role="button" tabIndex={0} aria-label={`Select ${location.name}`} onPointerDown={selectPlace} onClick={selectPlace} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') selectLocation(location.id); }}>
          <circle cx={location.position.x} cy={location.position.y} r="8" onPointerDown={selectPlace} onClick={selectPlace}/><circle cx={location.position.x} cy={location.position.y} r="3" className="place-core" onPointerDown={selectPlace} onClick={selectPlace}/><text x={location.position.x + 13} y={location.position.y - 10}>{location.name}</text>
        </g>; })}
        {routePoints.length > 1 && <>
          <path id="active-route-path" d={routeGeometryPath(routePoints)} className="campus-route" data-route-nodes={route?.nodeIds.join(' ')} filter="url(#route-shadow)"/>
          {[0, 1, 2].map(index => <g key={`${route?.edges.map(edge => edge.id).join('-')}-${index}`} className="route-flow-chevron" aria-hidden="true"><path d="M -8 -7 L 0 0 L -8 7"/><animateMotion dur="7s" begin={`${-index * 2.3}s`} repeatCount="indefinite" rotate="auto"><mpath href="#active-route-path"/></animateMotion></g>)}
        </>}
        {routePoints.length > 0 && <>
          <g className="route-marker start"><circle cx={routePoints[0]!.x} cy={routePoints[0]!.y} r="16"/><text x={routePoints[0]!.x} y={routePoints[0]!.y + 4}>A</text></g>
          <g className="route-marker destination"><circle cx={routePoints.at(-1)!.x} cy={routePoints.at(-1)!.y} r="16"/><text x={routePoints.at(-1)!.x} y={routePoints.at(-1)!.y + 4}>B</text></g>
        </>}
      </g>
    </svg>
    <div className="campus-map-controls" aria-label="Map controls"><button aria-label="Zoom in" onClick={() => zoomAt(view.scale * 1.2)}><Plus size={16}/></button><button aria-label="Zoom out" onClick={() => zoomAt(view.scale / 1.2)}><Minus size={16}/></button><button aria-label="Reset map view" onClick={() => setView({ scale: 1, x: 0, y: 0 })}><RotateCcw size={15}/></button></div>
    <div className="map-zoom-level">{Math.round(view.scale * 100)}%</div>
    <div className="map-demo-label">DEMONSTRATION DATA · SCHEMATIC PLAN · GREENERY ILLUSTRATIVE</div>
  </div>;
}
