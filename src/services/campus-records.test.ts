import { describe, expect, it } from 'vitest';
import seed from '../data/campus.json';
import type { CampusDataset } from '../types/campus';
import { campusService, validateDataset } from './campusService';
import { answerCampusQuestion } from './assistantService';
import { blockCFloorPlans } from '../data/blockCFloorPlans';

const data = seed as CampusDataset;

describe('CMRIT structure records and discovery', () => {
  it('contains all four blocks and keeps unknown floor layouts unassigned', () => {
    expect(data.campusBlocks?.map(block => block.code)).toEqual(['A', 'B', 'C', 'D']);
    expect(data.campusBlocks?.find(block => block.code === 'B')?.floors).toHaveLength(4);
    expect(data.campusBlocks?.find(block => block.code === 'C')?.floors).toHaveLength(5);
    expect(data.campusBlocks?.find(block => block.code === 'A')?.floors).toHaveLength(0);
    expect(data.campusBlocks?.find(block => block.code === 'D')?.floors).toHaveLength(0);
    expect(validateDataset(data)).toEqual([]);
  });
  it('provides five non-routable schematic floor plans transcribed from the supplied Block C boards', () => {
    const withCPlans = { ...data, floorPlans: blockCFloorPlans };
    expect(blockCFloorPlans.map(plan => plan.floorId)).toEqual([
      'block-c-floor-1','block-c-floor-2','block-c-floor-3','block-c-floor-4','block-c-floor-5',
    ]);
    expect(blockCFloorPlans.every(plan => plan.verification === 'UNVERIFIED' && plan.rooms.length >= 15)).toBe(true);
    expect(blockCFloorPlans[0]?.rooms.some(room => room.name === 'AEC/EC Lab')).toBe(true);
    expect(blockCFloorPlans[1]?.rooms.some(room => room.name === 'LH-207')).toBe(true);
    expect(blockCFloorPlans[2]?.rooms.some(room => room.name === 'L-303' && room.details?.includes('VLSI/MP'))).toBe(true);
    expect(blockCFloorPlans[3]?.rooms.some(room => room.name.includes('LAB-412a'))).toBe(true);
    expect(blockCFloorPlans[4]?.rooms.some(room => room.name.includes('Cybersecurity'))).toBe(true);
    expect(campusService.getDataset().floorPlans?.map(plan => plan.floorId)).toEqual(blockCFloorPlans.map(plan => plan.floorId));
    expect(validateDataset(withCPlans)).toEqual([]);
  });
  it('searches known places with floor and block filters without making them routable', () => {
    const result = campusService.searchFacilities({ query: 'Library', blockId: 'cmrit-block-b', floorId: 'block-b-second' });
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ name: 'Library', buildingName: 'Block B', floorName: 'Second Floor', verification: 'UNVERIFIED' });
    expect(result[0]?.routeLocationId).toBeUndefined();
  });
  it('calculates nearest facilities on the route graph, never by straight-line distance', () => {
    const nearest = campusService.findNearestFacility('demo-entry', 'Dining');
    expect(nearest[0]?.facility.name).toBe('Canteen');
    expect(nearest[0]?.route.meters).toBe(102);
    expect(nearest[0]?.route.nodeIds).toEqual(['n-entry', 'n-junction', 'n-canteen']);
  });
  it('answers Block B queries from known records and refuses unsurveyed block routes', () => {
    expect(answerCampusQuestion('Where is the library in Block B?', {}, data).text).toContain('Second Floor');
    expect(answerCampusQuestion('Where is the AIML department?', {}, data).text).toContain('first floor');
    expect(answerCampusQuestion('How do I reach Block C from Block B?', {}, data).text).toContain('pathways and entrances have not been surveyed');
  });
  it('does not label demonstration paths as verified accessible routes', () => {
    const reply = answerCampusQuestion('Find a wheelchair-accessible route from main entrance to AIML', {}, data);
    expect(reply.navigation).toBeUndefined();
    expect(reply.text).toContain('verified step-free pathways');
  });
  it('includes four fictional faculty demo profiles with explicit placeholder offices', () => {
    expect(data.faculty?.map(person => person.name)).toEqual(['Dr. Revathi', 'Prof. Kesavamoorthy', 'Dr. Meera Nair', 'Dr. Uma Raju']);
    expect(data.faculty?.every(person => person.demoIdentity && person.verification === 'DEMONSTRATION' && !person.officeLocationId)).toBe(true);
    expect(data.faculty?.every(person => person.officeLabel?.includes('placeholder') && (person.officeDetails?.length ?? 0) > 20)).toBe(true);
    expect(validateDataset(data)).toEqual([]);
  });
  it('searches faculty profiles by name and department', () => {
    expect(campusService.searchFaculty('Meera', data).map(person => person.name)).toEqual(['Dr. Meera Nair']);
    expect(campusService.searchFaculty('CSE', data).map(person => person.name)).toEqual(['Prof. Kesavamoorthy']);
    expect(campusService.searchFaculty('AIDS', data).map(person => person.name)).toEqual(['Dr. Uma Raju']);
  });
  it('searches facility categories and unassigned demo placeholders without inventing route nodes', () => {
    const labs = campusService.searchFacilities({ query: 'Physics', category: 'Laboratory', floorId: '__unassigned__' });
    expect(labs.map(item => item.name)).toEqual(['Physics Laboratory 1', 'Physics Laboratory 2']);
    expect(labs.every(item => !item.routeLocationId && item.locationLabel.toLowerCase().includes('pending'))).toBe(true);
    expect(campusService.searchFacilities({ query: 'Washrooms', blockId: '__unassigned__' })[0]?.buildingName).toBe('Location pending survey');
    expect(['Drinking-water points', 'Chemistry Laboratory 1', 'Chemistry Laboratory 2', 'First-aid point', 'Fire extinguishers', 'Emergency exits', 'Lobby'].every(name => campusService.searchFacilities({ query: name }).some(item => item.name === name))).toBe(true);
    expect(campusService.searchFacilities({ category: 'Library', blockId: 'cmrit-block-b', floorId: 'block-b-second' })[0]).toMatchObject({ buildingName: 'Block B', floorName: 'Second Floor', verification: 'UNVERIFIED' });
  });
  it('keeps known graph facilities navigable but all placeholders off the route graph', () => {
    const graphLibrary = campusService.searchFacilities({ query: 'Library' }).find(item => item.id === 'demo-library-room');
    const demoPlaceholders = campusService.searchFacilities({ query: 'Emergency exits' });
    expect(graphLibrary?.routeLocationId).toBe('demo-library-room');
    expect(demoPlaceholders).toHaveLength(1);
    expect(demoPlaceholders[0]?.routeLocationId).toBeUndefined();
    expect(demoPlaceholders[0]?.availability).toBeUndefined();
  });
});
