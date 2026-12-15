import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';
import { GROUND, LEVELS } from './levels';
import type { Hint, Seg } from './levels';

export const W = 360;
export const H = 600;
export const LEVEL_COUNT = LEVELS.length;
export const DOG_R = 18;
export const BEE_R = 5;
export const LINE_T = 4;
export const HIVE_R = 20;

export interface Bee {
  x: number;
  y: number;
  vx: number;
  vy: number;
  wander: number;
  delay: number;
}

export interface State extends LevelState {
  random: () => number;
  phase: 'draw' | 'swarm' | 'done';
  line: { x: number; y: number }[];
  inkUsed: number;
  inkMax: number;
  bees: Bee[];
  timer: number;
  survive: number;
  stung: boolean;
  outcomeT: number;
  bounces: number;
  thrifty: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function tune(d: DifficultySetting) {
  if (d === 'easy') return { bees: 6, speed: 125, survive: 8 };
  if (d === 'hard') return { bees: 11, speed: 185, survive: 12 };
  return { bees: 8, speed: 155, survive: 10 };
}

export function solid(s: State): Seg[] {
  const l = LEVELS[s.levelIndex];
  const out: Seg[] = [...l.walls, { x1: 0, y1: GROUND, x2: W, y2: GROUND }, { x1: 0, y1: 0, x2: 0, y2: H }, { x1: W, y1: 0, x2: W, y2: H }, { x1: 0, y1: 0, x2: W, y2: 0 }];
  for (let k = 1; k < s.line.length; k++) out.push({ x1: s.line[k - 1].x, y1: s.line[k - 1].y, x2: s.line[k].x, y2: s.line[k].y });
  return out;
}

function closest(px: number, py: number, sg: Seg) {
  const dx = sg.x2 - sg.x1;
  const dy = sg.y2 - sg.y1;
  const len2 = dx * dx + dy * dy || 1;
  const t = clamp(((px - sg.x1) * dx + (py - sg.y1) * dy) / len2, 0, 1);
  return { x: sg.x1 + dx * t, y: sg.y1 + dy * t };
}

export function loadLevel(s: State) {
  const l = LEVELS[s.levelIndex];
  s.phase = 'draw';
  s.line = [];
  s.inkUsed = 0;
  s.inkMax = l.ink;
  s.bees = [];
  s.timer = 0;
  s.survive = tune(s.difficulty).survive;
  s.stung = false;
  s.outcomeT = 0;
  s.banner = l.name;
  s.bannerT = 1;
}

export function create(difficulty: DifficultySetting, random: () => number, start = 0): State {
  const s = {
    ...baseState(),
    difficulty,
    random,
    levelIndex: clamp(start, 0, LEVEL_COUNT - 1),
    reached: Math.max(0, start),
    cleared: 0,
    won: false,
    cause: '',
    bounces: 0,
    thrifty: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

/** True if a point may hold ink: not on the dog, a hive or inside the ground. */
export function canInk(s: State, x: number, y: number) {
  const l = LEVELS[s.levelIndex];
  if (y > GROUND - 1 || x < 2 || x > W - 2 || y < 2) return false;
  if (Math.hypot(x - l.dog.x, y - l.dog.y) < DOG_R + 8) return false;
  return !l.hives.some((h) => Math.hypot(x - h.x, y - h.y) < HIVE_R + 6);
}

/** Adds a point to the line while ink lasts. */
export function addPoint(s: State, x: number, y: number): boolean {
  if (s.phase !== 'draw' || !canInk(s, x, y)) return false;
  const last = s.line[s.line.length - 1];
  if (last) {
    const d = Math.hypot(x - last.x, y - last.y);
    if (d < 5) return false;
    if (s.inkUsed + d > s.inkMax) return false;
    // Fill long jumps so the line has no holes.
    const steps = Math.ceil(d / 8);
    for (let k = 1; k <= steps; k++) {
      const px = last.x + ((x - last.x) * k) / steps;
      const py = last.y + ((y - last.y) * k) / steps;
      if (!canInk(s, px, py)) return false;
    }
    s.inkUsed += d;
  }
  s.line.push({ x, y });
  return true;
}

/** Ends the drawing and lets the bees out. */
export function release(s: State) {
  if (s.phase !== 'draw') return;
  const l = LEVELS[s.levelIndex];
  const t = tune(s.difficulty);
  s.phase = 'swarm';
  s.timer = 0;
  s.bees = [];
  for (const h of l.hives) {
    for (let k = 0; k < t.bees; k++) {
      s.bees.push({ x: h.x + (s.random() - 0.5) * 10, y: h.y + 14, vx: (s.random() - 0.5) * 60, vy: 40 + s.random() * 40, wander: s.random() * Math.PI * 2, delay: k * 0.18 });
    }
  }
  s.events.push('whoosh');
}

/** Draws a shield from arcs around the dog (used by hints and tests). */
export function drawArcs(s: State, hints: Hint[]) {
  const dog = LEVELS[s.levelIndex].dog;
  for (const h of hints) {
    if (Array.isArray(h)) {
      const [r, a0, a1] = h;
      for (let a = a0; a <= a1 + 0.01; a += 6) {
        const rad = (a * Math.PI) / 180;
        addPoint(s, dog.x + Math.cos(rad) * r, Math.min(GROUND - 2, dog.y + Math.sin(rad) * r));
      }
    } else {
      for (const [x, y] of h.line) addPoint(s, x, y);
    }
  }
}

function moveBee(s: State, b: Bee, dt: number, segs: Seg[], speed: number) {
  const dog = LEVELS[s.levelIndex].dog;
  const dx = dog.x - b.x;
  const dy = dog.y - b.y;
  const d = Math.hypot(dx, dy) || 1;
  b.wander += (s.random() - 0.5) * 6 * dt;
  const ax = (dx / d) * 320 + Math.cos(b.wander) * 220;
  const ay = (dy / d) * 320 + Math.sin(b.wander) * 220;
  b.vx += ax * dt;
  b.vy += ay * dt;
  const v = Math.hypot(b.vx, b.vy);
  if (v > speed) {
    b.vx = (b.vx / v) * speed;
    b.vy = (b.vy / v) * speed;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  for (const sg of segs) {
    const c = closest(b.x, b.y, sg);
    const ox = b.x - c.x;
    const oy = b.y - c.y;
    const dist = Math.hypot(ox, oy);
    const min = BEE_R + LINE_T / 2;
    if (dist < min) {
      const nx = dist > 0.001 ? ox / dist : 0;
      const ny = dist > 0.001 ? oy / dist : -1;
      b.x = c.x + nx * min;
      b.y = c.y + ny * min;
      const vn = b.vx * nx + b.vy * ny;
      if (vn < 0) {
        b.vx -= 1.6 * vn * nx;
        b.vy -= 1.6 * vn * ny;
        s.bounces++;
      }
    }
  }
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 200);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  const p = input.pointer;
  if (s.phase === 'draw') {
    if (p.down && p.active) {
      if (addPoint(s, p.x, p.y) && s.line.length % 4 === 0) s.events.push('tick');
    }
    if ((p.released && s.line.length > 1) || (input.pressed.has('action') && s.line.length > 1)) release(s);
    return;
  }
  if (s.phase === 'done') {
    s.outcomeT -= dt;
    if (s.outcomeT <= 0) {
      if (s.stung) loseRun(s, 'The puppy got stung');
      else nextLevel(s, LEVEL_COUNT, loadLevel);
    }
    return;
  }
  // Swarm.
  s.timer += dt;
  const t = tune(s.difficulty);
  const segs = solid(s);
  const dog = LEVELS[s.levelIndex].dog;
  const sub = 4;
  for (const b of s.bees) {
    if (b.delay > 0) {
      b.delay -= dt;
      continue;
    }
    for (let k = 0; k < sub; k++) moveBee(s, b, dt / sub, segs, t.speed);
    if (Math.hypot(b.x - dog.x, b.y - dog.y) < DOG_R + BEE_R) {
      s.stung = true;
      s.phase = 'done';
      s.outcomeT = 1;
      s.events.push('hit');
      burst(s.sparks, dog.x, dog.y, '#ef4444', 14, 140, s.random);
      return;
    }
  }
  if (s.timer >= s.survive) {
    s.phase = 'done';
    s.outcomeT = 1;
    const spare = Math.max(0, s.inkMax - s.inkUsed);
    s.score += 100 + Math.round(spare / 2);
    if (s.inkUsed < s.inkMax * 0.6) s.thrifty++;
    s.events.push('success');
    burst(s.sparks, dog.x, dog.y - 20, '#facc15', 20, 160, s.random);
  }
}
