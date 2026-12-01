import type { Position } from '../../types/campus';

/** Decorative, schematic tree symbols only. These positions are not campus survey data. */
export type IllustrativeTree = Position & { size: number; tone: 0 | 1 | 2 };

export const campusIllustrativeTrees: IllustrativeTree[] = [
  { space: 'SCHEMATIC', x: 74, y: 105, size: 1, tone: 0 },
  { space: 'SCHEMATIC', x: 112, y: 184, size: .82, tone: 1 },
  { space: 'SCHEMATIC', x: 236, y: 96, size: .9, tone: 2 },
  { space: 'SCHEMATIC', x: 260, y: 178, size: .72, tone: 0 },
  { space: 'SCHEMATIC', x: 98, y: 435, size: .82, tone: 2 },
  { space: 'SCHEMATIC', x: 132, y: 542, size: 1, tone: 1 },
  { space: 'SCHEMATIC', x: 265, y: 430, size: .9, tone: 0 },
  { space: 'SCHEMATIC', x: 263, y: 535, size: .75, tone: 2 },
  { space: 'SCHEMATIC', x: 730, y: 300, size: .82, tone: 1 },
  { space: 'SCHEMATIC', x: 914, y: 302, size: 1, tone: 0 },
  { space: 'SCHEMATIC', x: 916, y: 360, size: .76, tone: 2 },
  { space: 'SCHEMATIC', x: 340, y: 545, size: .78, tone: 0 },
  { space: 'SCHEMATIC', x: 638, y: 550, size: 1, tone: 1 },
  { space: 'SCHEMATIC', x: 352, y: 578, size: .85, tone: 2 },
  { space: 'SCHEMATIC', x: 632, y: 578, size: .72, tone: 0 },
];

/** Edge landscaping for the illustrative block overview; no surveyed placements implied. */
export const blockIllustrativeTrees: IllustrativeTree[] = [
  { space: 'SCHEMATIC', x: 82, y: 145, size: 1.05, tone: 0 },
  { space: 'SCHEMATIC', x: 295, y: 130, size: .8, tone: 1 },
  { space: 'SCHEMATIC', x: 620, y: 140, size: .9, tone: 2 },
  { space: 'SCHEMATIC', x: 930, y: 175, size: .9, tone: 0 },
  { space: 'SCHEMATIC', x: 242, y: 292, size: .75, tone: 2 },
  { space: 'SCHEMATIC', x: 686, y: 294, size: 1.05, tone: 1 },
  { space: 'SCHEMATIC', x: 925, y: 390, size: .78, tone: 2 },
  { space: 'SCHEMATIC', x: 300, y: 555, size: .95, tone: 0 },
  { space: 'SCHEMATIC', x: 650, y: 560, size: .82, tone: 1 },
];
