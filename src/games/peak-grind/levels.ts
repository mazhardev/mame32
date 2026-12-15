import type { Rect } from './physics';

export interface Stage {
  name: string;
  height: number;
  rects: Rect[];
  flag: { x: number; y: number };
}

export const WIDTH = 360;

function frame(height: number): Rect[] {
  return [
    { x: -60, y: -200, w: 60, h: height + 400 },
    { x: WIDTH, y: -200, w: 60, h: height + 400 },
    { x: -60, y: height - 20, w: WIDTH + 120, h: 80 },
    { x: -60, y: -260, w: WIDTH + 120, h: 60 },
  ];
}

function stairs(height: number, count: number, gap: number, place: (k: number) => Rect) {
  const out: Rect[] = [];
  for (let k = 1; k <= count; k++) {
    const r = place(k);
    out.push({ ...r, y: height - 20 - k * gap });
  }
  return out;
}

function stage(name: string, count: number, gap: number, place: (k: number) => Rect, extra: (h: number) => Rect[] = () => []): Stage {
  const height = count * gap + 260;
  const ledges = stairs(height, count, gap, place);
  const top = ledges[ledges.length - 1];
  return { name, height, rects: [...frame(height), ...ledges, ...extra(height)], flag: { x: top.x + top.w / 2, y: top.y } };
}

export const STAGES: Stage[] = [
  stage('Foothills', 10, 90, (k) => ({ x: k % 2 ? 200 : 0, y: 0, w: 160, h: 26 })),
  stage('Zigzag Ridge', 12, 98, (k) => ({ x: [230, 120, 0, 120][k % 4], y: 0, w: 120, h: 24 })),
  stage('Peg Wall', 13, 90, (k) => ({ x: [60, 200, 270, 140, 30][k % 5], y: 0, w: 50, h: 22 })),
  stage(
    'The Chimney',
    14,
    88,
    (k) => ({ x: k % 2 ? 196 : 110, y: 0, w: 54, h: 20 }),
    (h) => [
      { x: 70, y: h - 20 - 14 * 88 - 40, w: 40, h: 14 * 88 - 60 },
      { x: 250, y: h - 20 - 14 * 88 - 40, w: 40, h: 14 * 88 - 60 },
    ],
  ),
  stage(
    'Overhang Pass',
    14,
    96,
    (k) => ({ x: k % 2 ? 210 : 10, y: 0, w: 140, h: 24 }),
    (h) => [
      { x: 150, y: h - 20 - 4 * 96 - 70, w: 60, h: 18 },
      { x: 150, y: h - 20 - 9 * 96 - 70, w: 60, h: 18 },
    ],
  ),
  stage('Summit Spire', 16, 100, (k) => ({ x: [240, 150, 40, 150, 260, 120][k % 6], y: 0, w: [100, 60, 100, 60, 90, 50][k % 6], h: 22 })),
];
