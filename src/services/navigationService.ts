import type { CampusDataset, Pathway, RouteResult, RouteStep } from '../types/campus';
import type { Preferences } from '../algorithms/graph';
import { dijkstra } from '../algorithms/dijkstra';
import { astar } from '../algorithms/astar';
export function findRoute(data: CampusDataset, fromLocationId: string, toLocationId: string, preferences: Preferences = {}, algorithm: 'dijkstra' | 'astar' = 'dijkstra'): RouteResult | null {
  const from = data.locations.find(x => x.id === fromLocationId), to = data.locations.find(x => x.id === toLocationId); if (!from || !to) return null;
  const edges = algorithm === 'astar' ? astar(data, from.nodeId, to.nodeId, preferences) : dijkstra(data, from.nodeId, to.nodeId, preferences); if (!edges) return null;
  const nodeIds = edges.length ? [edges[0]!.from, ...edges.map(e => e.to)] : [from.nodeId];
  const points = edges.flatMap((edge, index) => index === 0 ? edge.geometry : edge.geometry.slice(1));
  if (!edges.length) {
    const location = data.locations.find(candidate => candidate.nodeId === from.nodeId);
    if (!location) return null;
    points.push(location.position);
  }
  if (points.length < 1 || points.some(point => point.space !== data.map.coordinateSpace || !Number.isFinite(point.x) || !Number.isFinite(point.y))) return null;
  const meters = edges.reduce((sum, e) => sum + e.meters, 0);
  const locationsByNode = new Map(data.locations.map(location => [location.nodeId, location]));
  const steps: RouteStep[] = edges.map(edge => {
    const start = locationsByNode.get(edge.from), end = locationsByNode.get(edge.to);
    const floorTransition = Boolean(start?.floorId && end?.floorId && start.floorId !== end.floorId);
    const fromName = start?.name ?? edge.from, toName = end?.name ?? edge.to;
    const action = edge.type === 'STAIRS' ? 'Take the stairs' : edge.type === 'LIFT' ? 'Take the lift' : edge.type === 'RAMP' ? 'Follow the ramp' : edge.type === 'CORRIDOR' ? 'Continue through the corridor' : 'Follow the outdoor pathway';
    return { fromName, toName, pathwayType: edge.type, meters: edge.meters, floorTransition, instruction: floorTransition ? `${action} from ${fromName} to ${toName}, then continue on the destination floor.` : `${action} from ${fromName} toward ${toName}.` };
  });
  return { nodeIds, points: points as NonNullable<(typeof points)[number]>[], edges, meters, minutes: Math.ceil(meters / 75), steps };
}

export function findAlternativeRoute(data: CampusDataset, fromId: string, toId: string, previousEdges: Pathway[], preferences: Preferences = {}): RouteResult | null {
  const candidates = previousEdges.map(edge => findRoute(data, fromId, toId, { ...preferences, avoidPathwayIds: [...(preferences.avoidPathwayIds ?? []), edge.id] })).filter((candidate): candidate is RouteResult => Boolean(candidate) && candidate!.edges.map(edge => edge.id).join('|') !== previousEdges.map(edge => edge.id).join('|'));
  return candidates.sort((a, b) => a.meters - b.meters)[0] ?? null;
}
