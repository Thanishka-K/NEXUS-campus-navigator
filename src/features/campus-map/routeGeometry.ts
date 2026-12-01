import type { Position } from '../../types/campus';

/** Produces the SVG path string from the route engine's ordered pathway coordinates. */
export function routeGeometryPath(points: Position[]): string {
  return points.length ? `M ${points.map(point => `${point.x} ${point.y}`).join(' L ')}` : '';
}
