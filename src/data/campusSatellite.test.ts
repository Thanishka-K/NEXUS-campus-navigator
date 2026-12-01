import { describe, expect, it } from 'vitest';
import { campusService } from '../services/campusService';
import { campusSatelliteReference, nearestSatelliteBlock } from './campusSatellite';

describe('satellite campus reference anchors', () => {
  it('covers each reported A–D block once with a normalized illustrative anchor', () => {
    const blocks = campusService.getDataset().campusBlocks ?? [];
    const ids = campusSatelliteReference.blocks.map(anchor => anchor.blockId);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toHaveLength(4);
    for (const anchor of campusSatelliteReference.blocks) {
      expect(blocks.some(block => block.id === anchor.blockId)).toBe(true);
      expect(anchor.x).toBeGreaterThanOrEqual(0);
      expect(anchor.x).toBeLessThanOrEqual(1);
      expect(anchor.y).toBeGreaterThanOrEqual(0);
      expect(anchor.y).toBeLessThanOrEqual(1);
    }
  });

  it('uses screenshot-local dimensions and labels the anchors as approximate', () => {
    expect(campusSatelliteReference.width).toBeGreaterThan(0);
    expect(campusSatelliteReference.height).toBeGreaterThan(0);
    expect(campusSatelliteReference.status).toContain('APPROXIMATE');
    expect(campusSatelliteReference.attribution).toContain('Google Maps');
    expect(campusSatelliteReference.image).toBe('/campus/satellite-reference.jpg');
  });

  it('resolves clicks near a block anchor and ignores distant image clicks', () => {
    const anchor = campusSatelliteReference.blocks.find(item => item.code === 'C')!;
    const point = { x: anchor.x * campusSatelliteReference.width, y: anchor.y * campusSatelliteReference.height };
    expect(nearestSatelliteBlock(point, 150)?.blockId).toBe(anchor.blockId);
    expect(nearestSatelliteBlock({ x: 0, y: 0 }, 40)).toBeUndefined();
  });
});
