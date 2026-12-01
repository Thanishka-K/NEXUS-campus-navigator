import type { CampusDataset, Pathway } from '../types/campus';
export interface Preferences { avoidStairs?: boolean; avoidBlocked?: boolean; preferStepFree?: boolean; requireVerifiedStepFree?: boolean; avoidPathwayIds?: string[]; }
export function graphFromDataset(data: CampusDataset, preferences: Preferences = {}) {
  const graph = new Map<string, Pathway[]>();
  for (const edge of data.pathways) {
    if (preferences.avoidPathwayIds?.includes(edge.id)) continue;
    if (preferences.avoidBlocked !== false && edge.availability === 'BLOCKED') continue;
    if (preferences.avoidStairs && edge.type === 'STAIRS') continue;
    if (preferences.requireVerifiedStepFree && !(edge.verification === 'VERIFIED' && edge.accessibility.stepFree === true)) continue;
    graph.set(edge.from, [...(graph.get(edge.from) ?? []), edge]);
    graph.set(edge.to, [...(graph.get(edge.to) ?? []), { ...edge, from: edge.to, to: edge.from, geometry: [...edge.geometry].reverse() }]);
  }
  return graph;
}
