import type { Pathway } from '../types/campus';
import type { Preferences } from './graph';
import { graphFromDataset } from './graph';
export function dijkstra(data: Parameters<typeof graphFromDataset>[0], from: string, to: string, preferences?: Preferences): Pathway[] | null {
  if (from === to) return [];
  const graph = graphFromDataset(data, preferences), dist = new Map<string, number>([[from, 0]]), prev = new Map<string, Pathway>(), queue = new Set<string>([from]);
  while (queue.size) {
    let current: string | undefined, best = Infinity;
    for (const n of queue) if ((dist.get(n) ?? Infinity) < best) { current = n; best = dist.get(n)!; }
    if (!current) break; queue.delete(current); if (current === to) break;
    for (const edge of graph.get(current) ?? []) { const next = edge.to, cost = best + edge.meters; if (cost < (dist.get(next) ?? Infinity)) { dist.set(next, cost); prev.set(next, edge); queue.add(next); } }
  }
  if (!prev.has(to)) return null;
  const route: Pathway[] = []; let cursor = to;
  while (cursor !== from) { const edge = prev.get(cursor); if (!edge) return null; route.unshift(edge); cursor = edge.from; }
  return route;
}
