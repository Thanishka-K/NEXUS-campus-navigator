/**
 * Visual anchors matched approximately between the supplied annotated and
 * satellite screenshots. They are not surveyed geographic coordinates,
 * building footprints, or route nodes.
 */
export const campusSatelliteReference = {
  image: '/campus/satellite-reference.jpg',
  width: 1100,
  height: 562,
  status: 'DEMONSTRATION · APPROXIMATE VISUAL ANCHORS',
  attribution: 'Google Maps · Imagery ©2026 Airbus, Maxar Technologies · Map data ©2026 India, Google',
  blocks: [
    { blockId: 'cmrit-block-a', code: 'A', x: 0.482, y: 0.717 },
    { blockId: 'cmrit-block-b', code: 'B', x: 0.397, y: 0.815 },
    { blockId: 'cmrit-block-c', code: 'C', x: 0.265, y: 0.787 },
    { blockId: 'cmrit-block-d', code: 'D', x: 0.233, y: 0.600 },
  ],
} as const;

export function nearestSatelliteBlock(
  point: { x: number; y: number },
  maxDistance: number,
) {
  let nearest: (typeof campusSatelliteReference.blocks)[number] | undefined;
  let nearestDistance = maxDistance;
  for (const anchor of campusSatelliteReference.blocks) {
    const distance = Math.hypot(
      point.x - anchor.x * campusSatelliteReference.width,
      point.y - anchor.y * campusSatelliteReference.height,
    );
    if (distance <= nearestDistance) {
      nearest = anchor;
      nearestDistance = distance;
    }
  }
  return nearest;
}
