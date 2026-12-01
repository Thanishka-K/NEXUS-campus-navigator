import { describe, expect, it } from 'vitest';
import seed from '../data/campus.json';
import type { CampusDataset } from '../types/campus';
import { dijkstra } from './dijkstra';
import { astar } from './astar';
import { campusService, validateDataset } from '../services/campusService';
import { findRoute } from '../services/navigationService';
import { answerCampusQuestion, askLocalAssistant } from '../services/assistantService';
import { routeGeometryPath } from '../features/campus-map/routeGeometry';
const data = seed as CampusDataset;
describe('campus graph routing', () => {
  it('finds a shortest route and matching distance', () => { const route = findRoute(data, 'demo-entry', 'demo-aiml'); expect(route?.meters).toBe(64); expect(route?.nodeIds).toEqual(['n-entry','n-junction','n-lift-g','n-aiml']); });
  it('returns the exact pathway geometry in route order for different trips', () => {
    const examples = [['demo-entry','demo-aiml',64], ['demo-entry','demo-canteen',102], ['demo-junction','demo-library-room',95], ['demo-entry','demo-lab',69]] as const;
    for (const [from, to, meters] of examples) {
      const route = findRoute(data, from, to);
      expect(route?.meters).toBe(meters);
      expect(route?.nodeIds[0]).toBe(data.locations.find(item => item.id === from)?.nodeId);
      expect(route?.nodeIds.at(-1)).toBe(data.locations.find(item => item.id === to)?.nodeId);
      expect(route?.points).toEqual(route?.edges.flatMap((edge, index) => index === 0 ? edge.geometry : edge.geometry.slice(1)));
    }
  });
  it('builds the map SVG path from the ordered route geometry without shortcuts', () => {
    const route = findRoute(data, 'demo-entry', 'demo-canteen')!;
    expect(routeGeometryPath(route.points)).toBe(`M ${route.points.map(point => `${point.x} ${point.y}`).join(' L ')}`);
    expect(routeGeometryPath([])).toBe('');
  });
  it('reverses pathway geometry when walking an edge in reverse', () => {
    const route = findRoute(data, 'demo-aiml', 'demo-entry');
    expect(route?.nodeIds).toEqual(['n-aiml','n-lift-g','n-junction','n-entry']);
    expect(route?.points[0]).toEqual(data.locations.find(item => item.id === 'demo-aiml')?.position);
    expect(route?.points.at(-1)).toEqual(data.locations.find(item => item.id === 'demo-entry')?.position);
  });
  it('updates a destination and rejects unknown or inaccessible endpoints', () => {
    expect(findRoute(data, 'demo-entry', 'demo-library-room')?.nodeIds.at(-1)).toBe('n-library');
    expect(findRoute(data, 'demo-entry', 'demo-aiml')?.nodeIds.at(-1)).toBe('n-aiml');
    expect(findRoute(data, 'missing', 'demo-aiml')).toBeNull();
    expect(findRoute(data, 'demo-entry', 'demo-lab', { avoidStairs: true })).toBeNull();
  });
  it('Dijkstra and A* agree on optimal route cost', () => { expect(dijkstra(data,'n-entry','n-aiml')?.reduce((s,e)=>s+e.meters,0)).toBe(astar(data,'n-entry','n-aiml')?.reduce((s,e)=>s+e.meters,0)); });
  it('supports same-node and unreachable destinations', () => { expect(dijkstra(data,'n-entry','n-entry')).toEqual([]); expect(dijkstra(data,'not-a-node','n-entry')).toBeNull(); });
  it('filters stairs when requested', () => { expect(dijkstra(data,'n-entry','n-lab',{avoidStairs:true})).toBeNull(); });
  it('validates seed and catches dangling edges', () => { expect(validateDataset(data)).toEqual([]); const bad = structuredClone(data); bad.pathways[0]!.to = 'missing'; expect(validateDataset(bad).some(e=>e.includes('unknown endpoint'))).toBe(true); });
  it('rejects pathway geometry that does not meet its graph node', () => { const bad = structuredClone(data); bad.pathways[0]!.geometry[0]!.x += 1; expect(validateDataset(bad).some(e=>e.includes('geometry does not start'))).toBe(true); });
  it('searches centrally and answers assistant questions from data', () => { expect(campusService.search('library')[0]?.id).toBe('demo-library-room'); expect(askLocalAssistant('Where is the Library?')).toContain('demonstration record'); expect(askLocalAssistant('What is the moon made of?')).toContain('could not find'); });
  it('resolves varied names and calculates assistant routes from the shared engine', () => {
    const reply = answerCampusQuestion('Could you tell me how can I get to AIML from the main entrance?', {}, data);
    expect(reply.navigation?.fromId).toBe('demo-entry');
    expect(reply.navigation?.toId).toBe('demo-aiml');
    expect(reply.navigation?.route.nodeIds).toEqual(['n-entry', 'n-junction', 'n-lift-g', 'n-aiml']);
    expect(reply.text).toContain('Take the lift');
    expect(reply.text).toContain('64 illustrative metres');
  });
  it('asks for a manual origin and carries conversational context into follow-ups', () => {
    const first = answerCampusQuestion('How do I reach the library?', {}, data);
    expect(first.text).toContain('Where should the route start?');
    const info = answerCampusQuestion('Where is the library?', {}, data);
    expect(info.context.lastBuildingId).toBe('demo-library');
    expect(answerCampusQuestion('What about the second floor?', info.context, data).text).toContain('no second floor');
    expect(answerCampusQuestion('Find the nearest canteen', {}, data).text).toContain('Where are you starting from?');
  });
  it('answers campus-wide and building connectivity queries from records', () => {
    expect(answerCampusQuestion('What buildings are connected?', {}, data).text).toContain('Campus Hub');
    expect(answerCampusQuestion('What facilities are available on campus?', {}, data).text).toContain('Library');
  });
});
