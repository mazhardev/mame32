import { createRng } from '@/utils/random';

/** The course runs upward: y goes down as you race. Rails sit at LEFT and RIGHT. */
export const LEFT = 20;
export const RIGHT = 340;
export const SECTION = 320;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Sweeper {
  cx: number;
  cy: number;
  len: number;
  spin: number;
  phase: number;
}
export interface Pusher {
  cx: number;
  y: number;
  w: number;
  h: number;
  amp: number;
  freq: number;
  phase: number;
}
export interface Bumper {
  x: number;
  y: number;
  r: number;
}
/** A row the racers must pass through one of the gaps of (centre x and half width). */
export interface Squeeze {
  y: number;
  gaps: { x: number; half: number }[];
}

export interface Course {
  finishY: number;
  checkpoints: number[];
  holes: Rect[];
  walls: Rect[];
  sweepers: Sweeper[];
  pushers: Pusher[];
  bumpers: Bumper[];
  squeezes: Squeeze[];
  kinds: string[];
}

const KINDS = ['bumpers', 'holes', 'sweeper', 'pushers', 'gate'] as const;

/** Fills a band at y (height h) with rects, leaving the given gaps open. */
function bandWithGaps(y: number, h: number, gaps: { x: number; half: number }[]): Rect[] {
  const out: Rect[] = [];
  const sorted = [...gaps].sort((a, b) => a.x - b.x);
  let from = LEFT;
  for (const g of sorted) {
    if (g.x - g.half > from) out.push({ x: from, y, w: g.x - g.half - from, h });
    from = g.x + g.half;
  }
  if (from < RIGHT) out.push({ x: from, y, w: RIGHT - from, h });
  return out;
}

function twoGaps(r: () => number, half: number) {
  const span = RIGHT - LEFT - 4 * half - 40;
  const a = LEFT + half + 10 + r() * (span / 2);
  const b = a + 2 * half + 40 + r() * (RIGHT - half - 10 - (a + 2 * half + 40));
  return [
    { x: a, half },
    { x: Math.min(b, RIGHT - half - 6), half },
  ];
}

export function makeCourse(level: number): Course {
  const r = createRng(`wobble-race-${level}`).next;
  const sections = 4 + level;
  const c: Course = { finishY: -(sections * SECTION) - 140, checkpoints: [], holes: [], walls: [], sweepers: [], pushers: [], bumpers: [], squeezes: [], kinds: [] };
  let last = '';
  for (let k = 0; k < sections; k++) {
    const y0 = -(k * SECTION) - 100;
    c.checkpoints.push(y0);
    const mid = y0 - SECTION / 2;
    let kind: string = KINDS[Math.floor(r() * KINDS.length)];
    if (k === 0) kind = 'bumpers';
    if (kind === last) kind = KINDS[(KINDS.indexOf(kind as (typeof KINDS)[number]) + 1) % KINDS.length];
    last = kind;
    c.kinds.push(kind);
    if (kind === 'bumpers') {
      for (let i = 0; i < 5 + level; i++) {
        const b = { x: LEFT + 30 + r() * (RIGHT - LEFT - 60), y: y0 - 40 - r() * (SECTION - 80), r: 15 };
        if (c.bumpers.every((o) => Math.hypot(o.x - b.x, o.y - b.y) > 60)) c.bumpers.push(b);
      }
    } else if (kind === 'holes') {
      const half = Math.max(26, 38 - level * 2);
      const gaps = twoGaps(r, half);
      c.holes.push(...bandWithGaps(mid - 40, 80, gaps));
      c.squeezes.push({ y: mid, gaps });
    } else if (kind === 'gate') {
      const half = Math.max(24, 34 - level * 2);
      const gaps = twoGaps(r, half);
      c.walls.push(...bandWithGaps(mid - 10, 20, gaps));
      c.squeezes.push({ y: mid, gaps });
    } else if (kind === 'sweeper') {
      const spin = (1.3 + level * 0.18) * (r() < 0.5 ? -1 : 1);
      if (r() < 0.5) c.sweepers.push({ cx: 180, cy: mid, len: 240, spin, phase: r() * 6 });
      else {
        c.sweepers.push({ cx: 100, cy: mid - 50, len: 130, spin, phase: r() * 6 });
        c.sweepers.push({ cx: 260, cy: mid + 50, len: 130, spin: -spin, phase: r() * 6 });
      }
    } else {
      for (let i = 0; i < 3; i++) c.pushers.push({ cx: 180, y: y0 - 60 - i * 90, w: 90, h: 22, amp: 90 + r() * 30, freq: 1.1 + level * 0.15 + r() * 0.4, phase: r() * 6 });
    }
  }
  return c;
}

export function pusherX(p: Pusher, t: number) {
  return p.cx + Math.sin(t * p.freq + p.phase) * p.amp;
}

export function sweeperEnds(sw: Sweeper, t: number) {
  const a = sw.phase + t * sw.spin;
  const dx = (Math.cos(a) * sw.len) / 2;
  const dy = (Math.sin(a) * sw.len) / 2;
  return { x1: sw.cx - dx, y1: sw.cy - dy, x2: sw.cx + dx, y2: sw.cy + dy };
}
