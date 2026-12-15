import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';
import { createRng } from '@/utils/random';

export const W = 360;
export const H = 600;
export const LEVEL_COUNT = 12;
export const PIN_R = 13;
export const AREA = { x: 24, y: 80, w: W - 48, h: 440 };
const PINS = [6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 18, 20];
const SPACING = [70, 66, 62, 60, 58, 56, 54, 52, 50, 48, 46, 44];
const EDGE_RATE = [1.3, 1.4, 1.5, 1.55, 1.6, 1.65, 1.7, 1.75, 1.8, 1.85, 1.9, 2];

export interface Pt {
  x: number;
  y: number;
}

export interface Puzzle {
  solution: Pt[];
  start: Pt[];
  edges: [number, number][];
}

export interface State extends LevelState {
  random: () => number;
  puzzle: Puzzle;
  pins: Pt[];
  drag: number;
  grabDx: number;
  grabDy: number;
  moves: number;
  crossings: number;
  timeLeft: number;
  timed: boolean;
  hintsLeft: number;
  doneT: number;
  fastest: number;
  levelTime: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function tune(d: DifficultySetting) {
  if (d === 'easy') return { show: true, hints: 3, time: 0 };
  if (d === 'hard') return { show: false, hints: 0, time: 1 };
  return { show: true, hints: 1, time: 0 };
}

function cross(a: Pt, b: Pt, c: Pt, d: Pt) {
  const o = (p: Pt, q: Pt, r: Pt) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const d1 = o(c, d, a);
  const d2 = o(c, d, b);
  const d3 = o(a, b, c);
  const d4 = o(a, b, d);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

/** Pairs of ropes that cross. Ropes sharing a pin never count. */
export function crossingPairs(pins: Pt[], edges: [number, number][]) {
  const out: [number, number][] = [];
  for (let i = 0; i < edges.length; i++) {
    for (let j = i + 1; j < edges.length; j++) {
      const [a, b] = edges[i];
      const [c, d] = edges[j];
      if (a === c || a === d || b === c || b === d) continue;
      if (cross(pins[a], pins[b], pins[c], pins[d])) out.push([i, j]);
    }
  }
  return out;
}

/** Builds a tangle: well spaced pins joined by ropes that never cross, then shuffled. An untangled layout always exists. */
export function makePuzzle(index: number): Puzzle {
  const r = createRng(`knot-undo-${index}`).next;
  const n = PINS[index];
  for (let attempt = 0; attempt < 200; attempt++) {
    const solution: Pt[] = [];
    let tries = 0;
    while (solution.length < n && tries < 4000) {
      tries++;
      const p = { x: AREA.x + PIN_R + 6 + r() * (AREA.w - 2 * PIN_R - 12), y: AREA.y + PIN_R + 6 + r() * (AREA.h - 2 * PIN_R - 12) };
      if (solution.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > SPACING[index])) solution.push(p);
    }
    if (solution.length < n) continue;
    // Shortest ropes first, skipping any that would cross one already laid.
    const pairs: [number, number, number][] = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push([i, j, Math.hypot(solution[i].x - solution[j].x, solution[i].y - solution[j].y)]);
    pairs.sort((a, b) => a[2] - b[2]);
    const edges: [number, number][] = [];
    const want = Math.round(n * EDGE_RATE[index]);
    for (const [i, j] of pairs) {
      if (edges.length >= want) break;
      const trial: [number, number][] = [...edges, [i, j]];
      if (crossingPairs(solution, trial).length > 0) continue;
      // Keep ropes from grazing a pin they do not touch.
      if (solution.some((p, k) => k !== i && k !== j && segDist(p, solution[i], solution[j]) < PIN_R + 4)) continue;
      edges.push([i, j]);
    }
    const degree = solution.map(() => 0);
    for (const [a, b] of edges) {
      degree[a]++;
      degree[b]++;
    }
    if (degree.some((d) => d < 2)) continue;
    // Scramble around a circle so the ropes tangle.
    const order = solution.map((_, k) => k).sort(() => r() - 0.5);
    const cx = AREA.x + AREA.w / 2;
    const cy = AREA.y + AREA.h / 2;
    const rad = Math.min(AREA.w, AREA.h) / 2 - PIN_R - 4;
    const start = solution.map(() => ({ x: 0, y: 0 }));
    order.forEach((id, k) => {
      const a = (k / order.length) * Math.PI * 2;
      start[id] = { x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad };
    });
    if (crossingPairs(start, edges).length < 2 + index) continue;
    return { solution, start, edges };
  }
  throw new Error('no tangle');
}

function segDist(p: Pt, a: Pt, b: Pt) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}

export function loadLevel(s: State) {
  s.puzzle = makePuzzle(s.levelIndex);
  s.pins = s.puzzle.start.map((p) => ({ ...p }));
  s.drag = -1;
  s.moves = 0;
  s.crossings = crossingPairs(s.pins, s.puzzle.edges).length;
  const t = tune(s.difficulty);
  s.timed = t.time > 0;
  s.timeLeft = 40 + s.pins.length * 7;
  s.hintsLeft = t.hints;
  s.doneT = 0;
  s.levelTime = 0;
  s.banner = `Knot ${s.levelIndex + 1}`;
  s.bannerT = 0.9;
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
    fastest: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

export function pinAt(s: State, x: number, y: number) {
  for (let k = s.pins.length - 1; k >= 0; k--) if (Math.hypot(s.pins[k].x - x, s.pins[k].y - y) <= PIN_R + 8) return k;
  return -1;
}

function settle(s: State) {
  s.crossings = crossingPairs(s.pins, s.puzzle.edges).length;
  if (s.crossings === 0 && s.doneT <= 0) {
    s.doneT = 1;
    s.events.push('levelComplete');
    for (const p of s.pins) burst(s.sparks, p.x, p.y, '#4ade80', 6, 90, s.random);
  }
}

/** Places a pin (one move). */
export function movePin(s: State, k: number, x: number, y: number) {
  s.pins[k] = { x: clamp(x, AREA.x + PIN_R, AREA.x + AREA.w - PIN_R), y: clamp(y, AREA.y + PIN_R, AREA.y + AREA.h - PIN_R) };
  s.moves++;
  settle(s);
}

/** Puts one misplaced pin back where the untangled knot wants it. */
export function takeHint(s: State) {
  if (s.hintsLeft <= 0 || s.doneT > 0) return false;
  const sol = s.puzzle.solution;
  let worst = -1;
  let far = 0;
  s.pins.forEach((p, k) => {
    const d = Math.hypot(p.x - sol[k].x, p.y - sol[k].y);
    if (d > far) {
      far = d;
      worst = k;
    }
  });
  if (worst < 0) return false;
  s.hintsLeft--;
  s.pins[worst] = { ...sol[worst] };
  s.events.push('powerup');
  settle(s);
  return true;
}

export const HINT_BTN = { x: W - 110, y: 534, w: 96, h: 40 };

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 120);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  if (s.doneT > 0) {
    s.doneT -= dt;
    if (s.doneT <= 0) {
      s.score += 100 + Math.max(0, 60 - s.moves) * 2 + (s.timed ? Math.round(s.timeLeft) : 0);
      if (s.levelTime < 30) s.fastest++;
      nextLevel(s, LEVEL_COUNT, loadLevel);
    }
    return;
  }
  s.levelTime += dt;
  if (s.timed) {
    s.timeLeft -= dt;
    if (s.timeLeft <= 0) {
      loseRun(s, 'Time ran out with the ropes still tangled');
      return;
    }
  }
  const p = input.pointer;
  if (p.pressed) {
    if (p.x >= HINT_BTN.x && p.x <= HINT_BTN.x + HINT_BTN.w && p.y >= HINT_BTN.y && p.y <= HINT_BTN.y + HINT_BTN.h) {
      takeHint(s);
      return;
    }
    s.drag = pinAt(s, p.x, p.y);
    if (s.drag >= 0) {
      s.grabDx = s.pins[s.drag].x - p.x;
      s.grabDy = s.pins[s.drag].y - p.y;
      s.events.push('select');
    }
  }
  if (s.drag >= 0 && p.down) {
    const k = s.drag;
    s.pins[k] = { x: clamp(p.x + s.grabDx, AREA.x + PIN_R, AREA.x + AREA.w - PIN_R), y: clamp(p.y + s.grabDy, AREA.y + PIN_R, AREA.y + AREA.h - PIN_R) };
    s.crossings = crossingPairs(s.pins, s.puzzle.edges).length;
  }
  if (s.drag >= 0 && (p.released || !p.down)) {
    const k = s.drag;
    s.drag = -1;
    movePin(s, k, s.pins[k].x, s.pins[k].y);
  }
}
