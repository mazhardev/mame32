import type { DifficultySetting } from '@/types';
import { createRng } from '@/utils/random';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';

export const W = 360;
export const H = 600;
export const SLOTS = 3;
export const LEVEL_COUNT = 15;
export const SHELF_W = 108;
export const SLOT_W = 34;
export const SHELF_H = 112;
export const SHELVES_Y = 96;
export const GOODS = ['🧃', '🥫', '🍪', '🧁', '🍫', '🥤', '🧴', '🍯', '🧀', '🥨', '🍩', '🍬', '🧂', '🥛', '🍓', '🫙'];

/** -1 = empty. Layer 0 is the front row; deeper layers wait behind. */
export type Shelf = number[][];

export interface State extends LevelState {
  random: () => number;
  shelves: Shelf[];
  held: { shelf: number; slot: number } | null;
  timeLeft: number;
  timeMax: number;
  moves: number;
  sets: number;
  combo: number;
  comboT: number;
  bestCombo: number;
  fast: number;
  pops: { shelf: number; t: number; item: number }[];
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function shelfRect(k: number) {
  const col = k % 3;
  const row = Math.floor(k / 3);
  return { x: 6 + col * (SHELF_W + 8), y: SHELVES_Y + row * (SHELF_H + 26), w: SHELF_W, h: SHELF_H };
}
export function slotRect(k: number, slot: number) {
  const r = shelfRect(k);
  return { x: r.x + 3 + slot * (SLOT_W + 1), y: r.y + 30, w: SLOT_W, h: 70 };
}

export function buildLevel(index: number, variant: number): Shelf[] {
  const random = createRng(`shelf-sort-${index}-${variant}`).next;
  const n = Math.min(4 + Math.floor(index / 2), 9);
  const layers = Math.min(1 + Math.floor((index + 1) / 4), 4);
  const total = n * SLOTS * layers;
  const empty = layers === 1 ? 3 : n + 2;
  const count = Math.floor((total - empty) / 3) * 3;
  const kinds = Math.min(GOODS.length, Math.max(3, Math.floor(count / 3)));
  const items: number[] = [];
  for (let k = 0; k < count / 3; k++) {
    const kind = k < kinds ? k : Math.floor(random() * kinds);
    items.push(kind, kind, kind);
  }
  for (let k = items.length - 1; k > 0; k--) {
    const j = Math.floor(random() * (k + 1));
    [items[k], items[j]] = [items[j], items[k]];
  }
  // Fill back layers first so the gaps end up at the front.
  const shelves: Shelf[] = Array.from({ length: n }, () => Array.from({ length: layers }, () => [-1, -1, -1]));
  let at = 0;
  for (let layer = layers - 1; layer >= 0; layer--) {
    for (let k = 0; k < n; k++) {
      for (let slot = 0; slot < SLOTS; slot++) {
        if (at < items.length) shelves[k][layer][slot] = items[at++];
      }
    }
  }
  // Mix the front row so the empties are spread out.
  const front = shelves.flatMap((sh) => sh[0]);
  for (let k = front.length - 1; k > 0; k--) {
    const j = Math.floor(random() * (k + 1));
    [front[k], front[j]] = [front[j], front[k]];
  }
  shelves.forEach((sh, k) => (sh[0] = front.slice(k * SLOTS, k * SLOTS + SLOTS)));
  // A front row must never start as a finished set.
  for (const sh of shelves) {
    if (sh[0][0] >= 0 && sh[0][0] === sh[0][1] && sh[0][1] === sh[0][2]) {
      const other = shelves.find((o) => o !== sh && o[0].some((v) => v !== sh[0][0]));
      if (other) {
        const j = other[0].findIndex((v) => v !== sh[0][0]);
        [sh[0][2], other[0][j]] = [other[0][j], sh[0][2]];
      }
    }
  }
  return shelves;
}

/** Clears full matching fronts and pulls back rows forward; returns sets cleared. */
export function settle(shelves: Shelf[], onClear?: (k: number, item: number) => void): number {
  let cleared = 0;
  let again = true;
  while (again) {
    again = false;
    shelves.forEach((sh, k) => {
      const f = sh[0];
      if (f[0] >= 0 && f[0] === f[1] && f[1] === f[2]) {
        onClear?.(k, f[0]);
        sh[0] = [-1, -1, -1];
        cleared++;
        again = true;
      }
      if (sh[0].every((v) => v < 0) && sh.length > 1 && sh.slice(1).some((l) => l.some((v) => v >= 0))) {
        sh.shift();
        sh.push([-1, -1, -1]);
        again = true;
      }
    });
  }
  return cleared;
}

export const remaining = (shelves: Shelf[]) => shelves.reduce((t, sh) => t + sh.reduce((u, l) => u + l.filter((v) => v >= 0).length, 0), 0);

type Move = [number, number, number, number];

/** Every legal move, best first, by a careful player's taste. */
export function rankMoves(shelves: Shelf[]): Move[] {
  const out: { m: Move; score: number }[] = [];
  for (let a = 0; a < shelves.length; a++) {
    for (let i = 0; i < SLOTS; i++) {
      const item = shelves[a][0][i];
      if (item < 0) continue;
      const fromSame = shelves[a][0].filter((v) => v === item).length;
      const fromCount = shelves[a][0].filter((v) => v >= 0).length;
      for (let b = 0; b < shelves.length; b++) {
        if (b === a) continue;
        const j = shelves[b][0].indexOf(-1);
        if (j < 0) continue;
        const same = shelves[b][0].filter((v) => v === item).length;
        const other = shelves[b][0].filter((v) => v >= 0 && v !== item).length;
        let score = same * 12 - other * 7 - fromSame * 10;
        if (same === 2) score += 200;
        if (fromCount === 1) score += 6 + (shelves[a].length > 1 && shelves[a][1].some((v) => v >= 0) ? 6 : 0);
        out.push({ m: [a, i, b, j], score });
      }
    }
  }
  return out.sort((x, y) => y.score - x.score).map((x) => x.m);
}

const key = (shelves: Shelf[]) => shelves.map((sh) => sh.map((l) => l.join(',')).join('|')).join('/');

function apply(shelves: Shelf[], [a, i, b, j]: Move) {
  shelves[b][0][j] = shelves[a][0][i];
  shelves[a][0][i] = -1;
  settle(shelves);
}

/** The move a careful player makes next, avoiding positions already seen. */
export function bestMove(shelves: Shelf[], seen?: Set<string>): Move | null {
  for (const m of rankMoves(shelves)) {
    if (!seen) return m;
    const copy = shelves.map((sh) => sh.map((l) => l.slice()));
    apply(copy, m);
    if (!seen.has(key(copy))) return m;
  }
  return null;
}

export const positionKey = key;

/** Plays a level with bestMove; returns moves used or -1. */
export function solves(level: Shelf[], limit = 400): number {
  const shelves = level.map((sh) => sh.map((l) => l.slice()));
  const seen = new Set<string>([key(shelves)]);
  for (let step = 0; step < limit; step++) {
    if (remaining(shelves) === 0) return step;
    const m = bestMove(shelves, seen);
    if (!m) return -1;
    apply(shelves, m);
    seen.add(key(shelves));
  }
  return -1;
}

const cache = new Map<number, { shelves: Shelf[]; moves: number }>();
export function level(index: number) {
  if (!cache.has(index)) {
    let found = { shelves: buildLevel(index, 0), moves: 200 };
    for (let v = 0; v < 300; v++) {
      const l = buildLevel(index, v);
      const moves = solves(l);
      if (moves >= 0) {
        found = { shelves: l, moves };
        break;
      }
    }
    cache.set(index, found);
  }
  return cache.get(index)!;
}

export function timeFor(index: number, d: DifficultySetting) {
  const items = remaining(level(index).shelves);
  const factor = d === 'easy' ? 1.7 : d === 'hard' ? 1 : 1.3;
  return Math.round(20 + items * factor);
}

export function loadLevel(s: State) {
  s.shelves = level(s.levelIndex).shelves.map((sh) => sh.map((l) => l.slice()));
  s.held = null;
  s.timeMax = timeFor(s.levelIndex, s.difficulty);
  s.timeLeft = s.timeMax;
  s.banner = `Level ${s.levelIndex + 1}`;
  s.bannerT = 0.8;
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
    moves: 0,
    sets: 0,
    combo: 0,
    comboT: 0,
    bestCombo: 0,
    fast: 0,
    pops: [],
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

/** Moves an item from one front slot to an empty front slot on another shelf. */
export function move(s: State, a: number, i: number, b: number, j: number): boolean {
  if (s.over || a === b || s.shelves[a]?.[0][i] < 0 || s.shelves[b]?.[0][j] !== -1) return false;
  s.shelves[b][0][j] = s.shelves[a][0][i];
  s.shelves[a][0][i] = -1;
  s.moves++;
  s.events.push('click');
  const cleared = settle(s.shelves, (k, item) => {
    const r = shelfRect(k);
    s.pops.push({ shelf: k, t: 0.5, item });
    burst(s.sparks, r.x + r.w / 2, r.y + 60, '#fde047', 12, 130, s.random);
  });
  if (cleared) {
    s.sets += cleared;
    s.combo = s.comboT > 0 ? s.combo + cleared : cleared;
    s.comboT = 4;
    s.bestCombo = Math.max(s.bestCombo, s.combo);
    s.score += cleared * (20 + 10 * Math.min(s.combo, 5));
    s.events.push('success');
  }
  if (remaining(s.shelves) === 0) {
    s.score += 100 + Math.floor(s.timeLeft) * 2;
    if (s.timeLeft > s.timeMax / 2) s.fast++;
    nextLevel(s, LEVEL_COUNT, loadLevel);
  } else if (!s.shelves.some((sh) => sh[0].includes(-1))) loseRun(s, 'No space left on the shelves');
  return true;
}

export function slotAt(s: State, x: number, y: number): { shelf: number; slot: number } | null {
  for (let k = 0; k < s.shelves.length; k++) {
    const r = shelfRect(k);
    if (x < r.x || x > r.x + r.w || y < r.y || y > r.y + r.h) continue;
    const slot = clamp(Math.floor((x - r.x - 3) / (SLOT_W + 1)), 0, SLOTS - 1);
    return { shelf: k, slot };
  }
  return null;
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 200);
  for (const p of s.pops) p.t -= dt;
  s.pops = s.pops.filter((p) => p.t > 0);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  s.comboT -= dt;
  s.timeLeft -= dt;
  if (s.timeLeft <= 0) {
    s.timeLeft = 0;
    loseRun(s, 'Time is up');
    return;
  }
  const p = input.pointer;
  if (!p.pressed) return;
  const hit = slotAt(s, p.x, p.y);
  if (!hit) {
    s.held = null;
    return;
  }
  const front = s.shelves[hit.shelf][0];
  if (s.held) {
    if (s.held.shelf === hit.shelf) {
      s.held = front[hit.slot] >= 0 ? hit : null;
      return;
    }
    // Drop on the tapped slot if empty, else the first gap on that shelf.
    const j = front[hit.slot] < 0 ? hit.slot : front.indexOf(-1);
    if (j < 0 || !move(s, s.held.shelf, s.held.slot, hit.shelf, j)) {
      s.events.push('blip');
      if (front[hit.slot] >= 0) s.held = hit;
      return;
    }
    s.held = null;
  } else if (front[hit.slot] >= 0) {
    s.held = hit;
    s.events.push('select');
  }
}
