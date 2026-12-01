import type { CampusDataset, Pathway, RouteResult } from '../types/campus';
import { campusService } from './campusService';
import { findAlternativeRoute, findRoute } from './navigationService';

export interface AssistantContext {
  lastLocationId?: string;
  lastBuildingId?: string;
  lastRoute?: { fromId: string; toId: string; edges: Pathway[] };
}
export interface AssistantReply {
  text: string;
  context: AssistantContext;
  navigation?: { fromId: string; toId: string; route: RouteResult };
  choices?: { label: string; question: string }[];
}

const normalize = (value: string) => value.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
const words = (value: string) => normalize(value).split(' ').filter(word => word.length > 1 && !['the', 'and', 'for', 'how', 'where', 'what', 'which', 'from', 'with', 'reach', 'find', 'show', 'tell', 'about', 'there', 'this', 'that', 'can', 'you', 'get', 'does', 'have', 'are', 'is'].includes(word));
const categoryAliases: Record<string, string[]> = { Department: ['dept'], Laboratory: ['lab', 'labs'], Dining: ['canteen', 'cafeteria'], Washroom: ['restroom', 'toilet'] };
const acronym = (value: string) => value.split(/[^a-z0-9]+/i).filter(word => !['department', 'laboratory', 'lab', 'center', 'centre'].includes(word.toLowerCase())).map(word => /^[A-Z]{2,}$/.test(word) ? word : word[0]).join('').toLowerCase();
function resolveMentions(query: string, data: CampusDataset) {
  const q = normalize(query);
  const exact = data.locations.map(location => {
    const initialisms = location.name.match(/[A-Z]{2,}/g)?.join(' ') ?? '';
    const aliases = [location.name, location.category, ...(categoryAliases[location.category] ?? []), acronym(location.name), initialisms, (location.name.match(/[A-Z]{2,}/g) ?? []).join('')].map(normalize).filter(Boolean);
    const matched = aliases.filter(alias => alias.length > 2 && (q.includes(` ${alias} `) || q.startsWith(`${alias} `) || q.endsWith(` ${alias}`) || q === alias));
    const first = matched.length ? Math.min(...matched.map(alias => q.indexOf(alias))) : Number.MAX_SAFE_INTEGER;
    return { location, score: matched.length ? Math.max(...matched.map(alias => alias.length + 100)) : 0, first };
  }).filter(entry => entry.score > 0).sort((a, b) => a.first - b.first || b.score - a.score);
  if (exact.length) return exact.map(entry => entry.location);
  const queryWords = new Set(words(query));
  return data.locations.map(location => {
    const candidateWords = new Set([...words(location.name), ...words(location.category)]);
    const overlap = [...candidateWords].filter(word => queryWords.has(word)).length;
    return { location, score: overlap / Math.max(1, candidateWords.size) };
  }).filter(entry => entry.score >= .45).sort((a, b) => b.score - a.score).map(entry => entry.location);
}
const buildingName = (data: CampusDataset, buildingId?: string) => data.buildings.find(building => building.id === buildingId)?.name;
const status = (verification: string) => verification === 'DEMONSTRATION' ? ' (demonstration record)' : verification === 'UNVERIFIED' ? ' (unverified)' : '';
function locationDetails(location: CampusDataset['locations'][number], data: CampusDataset) {
  const floor = data.floors.find(item => item.id === location.floorId);
  return `${location.name}${status(location.verification)}: ${location.description}${location.buildingId ? ` Building: ${buildingName(data, location.buildingId)}.` : ''}${floor ? ` Floor: ${floor.name}.` : ''}`;
}

export function answerCampusQuestion(question: string, previous: AssistantContext = {}, dataset: CampusDataset = campusService.getDataset()): AssistantReply {
  const q = normalize(question), mentions = resolveMentions(question, dataset), context: AssistantContext = { ...previous };
  const routeIntent = /\b(route|directions?|navigate|how do i|how can i|how far|how long|reach|take me|get to|guide me|point me to)\b/.test(q);
  const altIntent = /\b(another|alternative|different) route\b/.test(q);
  const floorIntent = /\b(floor|level|storey|story)\b/.test(q);
  const facilitiesIntent = /\b(facilit(y|ies)|what is in|what's in|available in)\b/.test(q);
  const nearbyIntent = /\b(near|nearby|closest|nearest)\b/.test(q);
  const referenced = mentions.length ? mentions : (/(\bthere\b|\bit\b|\bthat place\b)/.test(q) && context.lastLocationId ? [dataset.locations.find(item => item.id === context.lastLocationId)!].filter(Boolean) : []);

  const blocks = dataset.campusBlocks ?? [];
  const namedBlocks = blocks.filter(block => q.includes(normalize(block.name)) || new RegExp(`\\bblock ${block.code.toLowerCase()}\\b`).test(q));
  const namedArea = namedBlocks.flatMap(block => block.knownAreas.map(area => ({ block, area }))).find(item => q.includes(normalize(item.area.name)));
  const namedDepartment = (dataset.departments ?? []).find(department => q.includes(normalize(department.name)));
  if (routeIntent && namedBlocks.length) return { text: `I cannot calculate a campus route to ${namedBlocks.map(block => block.name).join(' and ')} yet. Inter-block pathways and entrances have not been surveyed, and the existing route graph is a separate demonstration.`, context };
  if (namedBlocks.length && namedArea && !routeIntent) {
    const floor = namedBlocks[0]!.floors.find(item => item.id === namedArea.area.floorId);
    return { text: `${namedArea.area.name} is reported in ${namedBlocks[0]!.name}${floor ? `, ${floor.label}` : ''}. ${namedArea.area.details} This record is ${namedArea.area.verification.toLowerCase()}.`, context };
  }
  if (namedDepartment && !routeIntent) {
    const blockNames = namedDepartment.knownBlockIds.map(id => blocks.find(block => block.id === id)?.name).filter(Boolean);
    return { text: `${namedDepartment.name}: ${namedDepartment.notes} Reported block${blockNames.length === 1 ? '' : 's'}: ${blockNames.join(', ') || 'not recorded'}. These records are ${namedDepartment.verification.toLowerCase()}; exact offices and rooms are pending survey.`, context };
  }
  if (namedBlocks.length && /\b(floor|level|building|where|what|facilit|classroom|laborator|department)\b/.test(q) && !routeIntent) {
    const block = namedBlocks[0]!;
    const floorSummary = block.floors.length ? `${block.floors.length} configured floor record(s): ${block.floors.map(item => `${item.label}${item.knownUses.length ? ` — ${item.knownUses.join(', ')}` : ' — use pending survey'}`).join('; ')}.` : 'No floor count or floor labels are available yet.';
    return { text: `${block.name}: ${block.description} ${floorSummary}`, context };
  }

  if (altIntent && context.lastRoute) {
    const { fromId, toId, edges } = context.lastRoute;
    const route = findAlternativeRoute(dataset, fromId, toId, edges);
    if (!route) return { text: 'I could not find another open path in the current pathway graph. The previous route is still the only available route in this demonstration dataset.', context };
    context.lastRoute = { fromId, toId, edges: route.edges };
    return { text: `An alternative route is available: ${route.meters} illustrative metres, about ${route.minutes} minutes. ${route.steps.map(step => step.instruction).join(' ')}`, context, navigation: { fromId, toId, route } };
  }

  if (floorIntent) {
    const buildingId = referenced[0]?.buildingId ?? context.lastBuildingId;
    if (!buildingId) return { text: 'Which listed building should I check? Mention its name and I will look up the floors recorded for it.', context };
    const building = dataset.buildings.find(item => item.id === buildingId);
    const floors = dataset.floors.filter(item => item.buildingId === buildingId);
    const floorToken = q.match(/\b(ground|first|second|third|fourth|\d+(?:st|nd|rd|th)?)\b/);
    if (floorToken) {
      const ordinal: Record<string, number> = { ground: 0, first: 1, second: 2, third: 3, fourth: 4 };
      const requested = ordinal[floorToken[1]!] ?? Number.parseInt(floorToken[1]!, 10);
      const match = floors.find(floor => floor.level === requested || normalize(floor.name).includes(floorToken[1]!));
      if (!match) return { text: `The current dataset has no ${floorToken[1]} floor record for ${building?.name ?? 'that building'}.`, context: { ...context, lastBuildingId: buildingId } };
      return { text: `${building?.name ?? 'That building'} has a ${match.name} floor record${status(match.verification)}. Locations listed there: ${dataset.locations.filter(item => item.floorId === match.id).map(item => item.name).join(', ') || 'none in the current dataset'}.`, context: { ...context, lastBuildingId: buildingId } };
    }
    return { text: floors.length ? `${building?.name ?? 'That building'} has these floor records: ${floors.map(floor => `${floor.name}${status(floor.verification)}`).join(', ')}.` : `No floor records are available for ${building?.name ?? 'that building'}.`, context: { ...context, lastBuildingId: buildingId } };
  }

  if (facilitiesIntent) {
    const buildingId = referenced[0]?.buildingId ?? context.lastBuildingId;
    const found = dataset.locations.filter(location => !buildingId || location.buildingId === buildingId);
    if (buildingId) context.lastBuildingId = buildingId;
    const label = buildingId ? buildingName(dataset, buildingId) ?? 'that building' : 'campus';
    return found.length ? { text: `Places recorded for ${label}: ${found.map(location => `${location.name}${status(location.verification)}`).join(', ')}. This list reflects the current dataset only.`, context } : { text: `I do not have facility records for ${label} yet.`, context };
  }

  if (/\bbuilding(s)?\b/.test(q)) {
    if (/\bconnected|connectivity|between\b/.test(q)) {
      const byNode = new Map(dataset.locations.filter(item => item.buildingId).map(item => [item.nodeId, item.buildingId!]));
      const links = new Set<string>();
      for (const edge of dataset.pathways) {
        const left = byNode.get(edge.from), right = byNode.get(edge.to);
        if (left && right && left !== right) links.add([left, right].sort().join('|'));
      }
      const names = [...links].map(pair => pair.split('|').map(id => buildingName(dataset, id)).filter(Boolean).join(' ↔ '));
      return { text: names.length ? `The graph includes direct pathway links between: ${names.join('; ')}. These links are demonstration records.` : 'The current graph does not record direct connections between separate buildings.', context };
    }
    return { text: `Buildings in the current dataset: ${dataset.buildings.map(building => `${building.name}${status(building.verification)}`).join(', ')}.`, context };
  }

  if (nearbyIntent && /\b(nearest|closest)\s+(?:the\s+)?(?:canteen|dining|library|laboratory|lab)\b/.test(q) && !/\bfrom\b/.test(q)) return { text: 'I do not use live location. Where are you starting from? Choose a listed place and I can calculate the nearest matching destination from the graph.', context };
  if (nearbyIntent && referenced[0]) {
    const origin = referenced[0]; context.lastLocationId = origin.id;
    const targetCategory = /\bcanteen|dining\b/.test(q) ? 'Dining' : /\blibrary\b/.test(q) ? 'Library' : /\blaboratory|lab\b/.test(q) ? 'Laboratory' : undefined;
    const destinations = dataset.locations.filter(location => location.id !== origin.id && (!targetCategory || location.category === targetCategory)).map(location => ({ location, route: findRoute(dataset, origin.id, location.id) })).filter((item): item is { location: CampusDataset['locations'][number]; route: RouteResult } => Boolean(item.route)).sort((a, b) => a.route.meters - b.route.meters).slice(0, 4);
    return destinations.length ? { text: `By the current pathway graph, places nearest to ${origin.name} are: ${destinations.map(item => `${item.location.name} (${item.route.meters} m)`).join('; ')}. Distances are illustrative.`, context } : { text: `I cannot calculate nearby places from ${origin.name} because it has no connected route in the current graph.`, context };
  }
  if (nearbyIntent && !referenced[0]) return { text: 'I do not use live location. Which listed place should I use as the starting point for a nearby search?', context };

  if (routeIntent) {
    let destination = /\bthere\b/.test(q) && context.lastLocationId ? dataset.locations.find(item => item.id === context.lastLocationId) : referenced.at(-1);
    let origin = referenced.length > 1 ? referenced[0] : undefined;
    const fromIndex = q.lastIndexOf(' from '), toIndex = q.indexOf(' to ', fromIndex + 6);
    if (fromIndex >= 0) {
      const fromPhrase = q.slice(fromIndex + 6, toIndex > fromIndex ? toIndex : undefined);
      origin = resolveMentions(fromPhrase, dataset)[0] ?? origin;
      if (toIndex > fromIndex) destination = resolveMentions(q.slice(toIndex + 4), dataset)[0] ?? destination;
      else destination = resolveMentions(q.slice(0, fromIndex), dataset).at(-1) ?? destination;
    } else if (toIndex >= 0) {
      origin = resolveMentions(q.slice(0, toIndex), dataset).at(-1) ?? origin;
      destination = resolveMentions(q.slice(toIndex + 4), dataset)[0] ?? destination;
    }
    if (!origin && referenced[0] && destination && referenced[0].id !== destination.id) origin = referenced[0];
    if (!destination && /\bthere\b/.test(q) && context.lastRoute) destination = dataset.locations.find(item => item.id === context.lastRoute!.toId);
    if (!destination && context.lastLocationId && /\bthere\b|\bit\b/.test(q)) destination = dataset.locations.find(item => item.id === context.lastLocationId);
    if (!destination) return { text: 'Which listed destination do you mean? I can only route to places in the campus dataset.', context };
    if (!origin && context.lastRoute && /\bthere\b/.test(q)) origin = dataset.locations.find(item => item.id === context.lastRoute!.fromId);
    if (!origin && context.lastRoute) origin = dataset.locations.find(item => item.id === context.lastRoute!.fromId);
    if (!origin) return { text: `I found ${destination.name}. Where should the route start? I do not assume a GPS position.`, context: { ...context, lastLocationId: destination.id, lastBuildingId: destination.buildingId } };
    const accessible = /\b(accessible|wheelchair|step free|step-free|avoid stairs)\b/.test(q);
    const route = findRoute(dataset, origin.id, destination.id, accessible ? { avoidStairs: true, requireVerifiedStepFree: true } : {});
    if (!route) return { text: accessible ? `I could not find a route made entirely from verified step-free pathways between ${origin.name} and ${destination.name}. Accessibility data is incomplete, so I cannot label a route accessible.` : `I found ${destination.name}, but there is no open connected route from ${origin.name} in the current pathway graph.`, context };
    context.lastRoute = { fromId: origin.id, toId: destination.id, edges: route.edges };
    context.lastLocationId = destination.id; context.lastBuildingId = destination.buildingId;
    return { text: `Route from ${origin.name} to ${destination.name}: ${route.meters} illustrative metres, about ${route.minutes} minutes. ${route.steps.map(step => step.instruction).join(' ') || 'You are already at the destination.'}`, context, navigation: { fromId: origin.id, toId: destination.id, route } };
  }

  if (referenced.length > 1 && referenced[0]!.id !== referenced.at(-1)!.id) {
    const candidates = [...new Map(referenced.map(item => [item.id, item])).values()];
    return { text: `I found several possible places: ${candidates.map(item => item.name).join(', ')}. Which one do you mean?`, context, choices: candidates.map(item => ({ label: item.name, question: item.name })) };
  }
  if (referenced[0]) {
    const item = referenced[0]; context.lastLocationId = item.id; if (item.buildingId) context.lastBuildingId = item.buildingId;
    return { text: locationDetails(item, dataset), context };
  }
  const category = dataset.locations.filter(item => q.includes(normalize(item.category)));
  if (category.length) return { text: category.slice(0, 8).map(item => locationDetails(item, dataset)).join('\n'), context };
  return { text: 'I could not find that in the current campus dataset. Try a listed place, category, building, floor, or a route between two named locations.', context };
}

/** Backward-compatible string helper for callers that do not need actions or context. */
export function askLocalAssistant(question: string): string { return answerCampusQuestion(question).text; }
