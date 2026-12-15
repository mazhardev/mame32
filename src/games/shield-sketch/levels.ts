/** Shield Sketch levels: where the puppy sits, where the hives hang, the walls and the ink. */
export interface Seg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface SketchLevel {
  name: string;
  dog: { x: number; y: number };
  hives: { x: number; y: number }[];
  walls: Seg[];
  ink: number;
  /** A known good shield: arcs around the dog as [radius, from angle, to angle] in degrees (0 = right, 90 = down), or straight polylines. */
  hint: Hint[];
}

export type Hint = [number, number, number] | { line: [number, number][] };

export const GROUND = 560;
const seg = (x1: number, y1: number, x2: number, y2: number): Seg => ({ x1, y1, x2, y2 });
const box = (x: number, y: number, w: number, h: number): Seg[] => [seg(x, y, x + w, y), seg(x + w, y, x + w, y + h), seg(x + w, y + h, x, y + h), seg(x, y + h, x, y)];

export const LEVELS: SketchLevel[] = [
  { name: 'Dome', dog: { x: 180, y: GROUND - 20 }, hives: [{ x: 180, y: 110 }], walls: [], ink: 420, hint: [[62, 160, 380]] },
  { name: 'From the side', dog: { x: 270, y: GROUND - 20 }, hives: [{ x: 60, y: 140 }], walls: [], ink: 380, hint: [[62, 160, 380]] },
  { name: 'Corner', dog: { x: 322, y: GROUND - 20 }, hives: [{ x: 70, y: 120 }], walls: [], ink: 220, hint: [[62, 160, 300]] },
  { name: 'Two hives', dog: { x: 180, y: GROUND - 20 }, hives: [{ x: 50, y: 150 }, { x: 310, y: 150 }], walls: [], ink: 360, hint: [[64, 160, 380]] },
  { name: 'The pit', dog: { x: 180, y: GROUND - 20 }, hives: [{ x: 290, y: 130 }], walls: [seg(120, GROUND, 120, GROUND - 70), seg(240, GROUND, 240, GROUND - 70)], ink: 160, hint: [[64, 200, 340]] },
  { name: 'Ledge', dog: { x: 180, y: 380 }, hives: [{ x: 70, y: 110 }], walls: box(110, 400, 140, 24), ink: 420, hint: [[60, 155, 385]] },
  { name: 'Three hives', dog: { x: 180, y: GROUND - 20 }, hives: [{ x: 40, y: 200 }, { x: 180, y: 90 }, { x: 320, y: 200 }], walls: [], ink: 340, hint: [[66, 160, 380]] },
  { name: 'Roof over head', dog: { x: 120, y: GROUND - 20 }, hives: [{ x: 300, y: 260 }], walls: [seg(0, GROUND - 110, 200, GROUND - 110)], ink: 220, hint: [{ line: [[198, GROUND - 108], [198, GROUND - 2]] }] },
  { name: 'Short pencil', dog: { x: 180, y: GROUND - 20 }, hives: [{ x: 180, y: 100 }, { x: 320, y: 300 }], walls: [], ink: 260, hint: [[60, 160, 380]] },
  { name: 'High pillar', dog: { x: 180, y: 330 }, hives: [{ x: 50, y: 120 }, { x: 310, y: 470 }], walls: box(158, 352, 44, 208), ink: 460, hint: [[62, 120, 420]] },
];
