import type { CampusDataset, Pathway } from '../types/campus';
import type { Preferences } from './graph';
import { graphFromDataset } from './graph';
// Coordinates are from unrelated local map layers, so the safe heuristic is zero.
export function astar(data: CampusDataset, from: string, to: string, preferences?: Preferences): Pathway[] | null {
  if (from === to) return [];
  const graph = graphFromDataset(data, preferences), open = new Set([from]), g = new Map([[from, 0]]), prev = new Map<string, Pathway>();
  while (open.size) { let cur: string | undefined, low = Infinity; for (const n of open) if ((g.get(n) ?? Infinity) < low) { low = g.get(n)!; cur = n; }
    if (!cur) break; open.delete(cur); if (cur === to) break;
    for (const e of graph.get(cur) ?? []) { const score = low + e.meters; if (score < (g.get(e.to) ?? Infinity)) { g.set(e.to, score); prev.set(e.to, e); open.add(e.to); } }
  }
  if (!prev.has(to)) return null; const result: Pathway[] = []; let node = to;
  while (node !== from) { const e = prev.get(node); if (!e) return null; result.unshift(e); node = e.from; } return result;
}
