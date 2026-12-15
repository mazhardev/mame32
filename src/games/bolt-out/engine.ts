import type { DifficultySetting } from '@/types';
import { createRng } from '@/utils/random';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';

/**
 * Bolt Out: a screw puzzle. Coloured bolts hold layered planks to a board.
 * Tap a bolt that nothing covers: it flies into the open box of its colour,
 * or into the spare tray. A box of three bolts closes and the next arrives;
 * a plank with no bolts left drops away. Fill the tray and the level is lost.
 */

export const W = 360;
export const H = 600;
export const LEVEL_COUNT = 15;
export const BOX_SIZE = 3;
export const BOLT_R = 13;
export const BOARD = { x: 16, y: 170, w: 328, h: 410 };
export const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f97316', '#ec4899'];

export interface Plank {
  x: number;
  y: number;
  w: number;
  h: number;
  layer: number;
  tint: string;
  gone: boolean;
  fall: number;
}

export interface Bolt {
  x: number;
  y: number;
  color: number;
  plank: number;
  taken: boolean;
}

export interface Box {
  color: number;
  filled: number;
}

export interface Level {
  planks: Plank[];
  bolts: Bolt[];
  queue: number[];
}

export interface State extends LevelState {
  random: () => number;
  traySize: number;
  planks: Plank[];
  bolts: Bolt[];
  queue: number[];
  boxes: (Box | null)[];
  tray: number[];
  sparks: Spark[];
  flyers: { x: number; y: number; tx: number; ty: number; color: number; t: number }[];
  moves: number;
  trayPeak: number;
  tidy: number;
  banner: string;
  bannerT: number;
}

const TINTS = ['#b45309', '#a16207', '#78716c', '#0f766e', '#7c3aed', '#be123c'];

export const traySizeFor = (d: DifficultySetting) => (d === 'easy' ? 7 : d === 'normal' ? 5 : 4);

/** Can the bolt be reached: no plank above its own covers it? */
export function free(planks: Plank[], bolts: Bolt[], i: number): boolean {
  const b = bolts[i];
  if (b.taken) return false;
  const own = planks[b.plank].layer;
  return !planks.some(
    (p) => !p.gone && p.layer > own && b.x > p.x - BOLT_R * 0.6 && b.x < p.x + p.w + BOLT_R * 0.6 && b.y > p.y - BOLT_R * 0.6 && b.y < p.y + p.h + BOLT_R * 0.6,
  );
}

/** A level built from its number and a variant; levels() picks a variant the solver can clear. */
export function buildLevel(index: number, variant: number): Level {
  const rnd = createRng(`bolt-out-${index}-${variant}`).next;
  const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
  const nPlanks = Math.min(5 + index, 16);
  const nColors = Math.min(2 + Math.floor(index / 2), COLORS.length);
  const planks: Plank[] = [];
  const bolts: Omit<Bolt, 'color'>[] = [];
  for (let i = 0; i < nPlanks; i++) {
    const long = int(130, 260);
    const thick = 38;
    const horizontal = rnd() < 0.55;
    const w = horizontal ? long : thick;
    const h = horizontal ? thick : long * 0.8;
    const x = int(BOARD.x + 6, BOARD.x + BOARD.w - w - 6);
    const y = int(BOARD.y + 6, BOARD.y + BOARD.h - h - 6);
    planks.push({ x, y, w, h, layer: i, tint: TINTS[i % TINTS.length], gone: false, fall: 0 });
    const ends: [number, number][] = horizontal
      ? [
          [x + 20, y + h / 2],
          [x + w - 20, y + h / 2],
          [x + w / 2, y + h / 2],
        ]
      : [
          [x + w / 2, y + 20],
          [x + w / 2, y + h - 20],
          [x + w / 2, y + h / 2],
        ];
    const count = rnd() < 0.5 ? 2 : 3;
    for (let k = 0; k < count; k++) bolts.push({ x: ends[k][0], y: ends[k][1], plank: i, taken: false });
  }
  // Keep a multiple of three bolts; every plank keeps at least one.
  while (bolts.length % BOX_SIZE) {
    const counts = new Map<number, number>();
    for (const b of bolts) counts.set(b.plank, (counts.get(b.plank) ?? 0) + 1);
    const idx = bolts.findIndex((b) => (counts.get(b.plank) ?? 0) > 1);
    bolts.splice(idx, 1);
  }
  const triples = bolts.length / BOX_SIZE;
  const queue: number[] = [];
  for (let i = 0; i < triples; i++) queue.push(i % nColors);
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  const colors = queue.flatMap((c) => [c, c, c]);
  for (let i = colors.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [colors[i], colors[j]] = [colors[j], colors[i]];
  }
  return { planks, bolts: bolts.map((b, i) => ({ ...b, color: colors[i] })), queue };
}

/** The bolt a careful player would take next, or -1 when stuck. */
export function bestMove(planks: Plank[], bolts: Bolt[], boxes: (Box | null)[], queue: number[], tray: number[], traySize: number): number {
  const open = boxes.filter((b): b is Box => !!b).map((b) => b.color);
  let best = -1;
  let bestScore = -Infinity;
  for (let i = 0; i < bolts.length; i++) {
    if (!free(planks, bolts, i)) continue;
    const b = bolts[i];
    const p = planks[b.plank];
    const left = bolts.filter((o) => !o.taken && o.plank === b.plank).length;
    let score = open.includes(b.color) ? 100 : -1;
    if (score < 0) {
      if (tray.length >= traySize - 1) continue;
      const soon = queue.indexOf(b.color);
      score = soon < 0 ? -50 : -soon * 5;
    }
    score += (left === 1 ? 20 : 0) + p.layer;
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return best;
}

/** Plays a level with bestMove; true if it clears. */
export function solves(level: Level, traySize: number): boolean {
  const planks = level.planks.map((p) => ({ ...p }));
  const bolts = level.bolts.map((b) => ({ ...b }));
  const queue = level.queue.slice();
  const boxes: (Box | null)[] = [null, null];
  const tray: number[] = [];
  const refill = () => {
    for (let k = 0; k < boxes.length; k++) {
      if (boxes[k] || !queue.length) continue;
      const color = queue.shift()!;
      const box = { color, filled: 0 };
      for (let t = tray.length - 1; t >= 0 && box.filled < BOX_SIZE; t--) {
        if (tray[t] === color) {
          tray.splice(t, 1);
          box.filled++;
        }
      }
      boxes[k] = box.filled >= BOX_SIZE ? null : box;
      if (!boxes[k]) k--;
    }
  };
  refill();
  for (let step = 0; step < 400; step++) {
    if (bolts.every((b) => b.taken)) return true;
    const i = bestMove(planks, bolts, boxes, queue, tray, traySize);
    if (i < 0) return false;
    const b = bolts[i];
    b.taken = true;
    if (!bolts.some((o) => !o.taken && o.plank === b.plank)) planks[b.plank].gone = true;
    const k = boxes.findIndex((x) => x && x.color === b.color);
    if (k >= 0) {
      boxes[k]!.filled++;
      if (boxes[k]!.filled >= BOX_SIZE) {
        boxes[k] = null;
        refill();
      }
    } else {
      tray.push(b.color);
      if (tray.length > traySize) return false;
    }
  }
  return false;
}

const cache = new Map<string, Level>();
export function level(index: number, traySize: number): Level {
  const key = `${index}-${traySize}`;
  if (!cache.has(key)) {
    let found = buildLevel(index, 0);
    for (let v = 0; v < 60; v++) {
      const l = buildLevel(index, v);
      if (solves(l, traySize)) {
        found = l;
        break;
      }
    }
    cache.set(key, found);
  }
  return cache.get(key)!;
}

function refill(s: State) {
  for (let k = 0; k < s.boxes.length; k++) {
    if (s.boxes[k] || !s.queue.length) continue;
    const color = s.queue.shift()!;
    const box: Box = { color, filled: 0 };
    for (let t = s.tray.length - 1; t >= 0 && box.filled < BOX_SIZE; t--) {
      if (s.tray[t] === color) {
        s.tray.splice(t, 1);
        box.filled++;
      }
    }
    if (box.filled >= BOX_SIZE) {
      s.score += 30;
      k--;
      continue;
    }
    s.boxes[k] = box;
  }
}

export function loadLevel(s: State) {
  const l = level(s.levelIndex, s.traySize);
  s.planks = l.planks.map((p) => ({ ...p }));
  s.bolts = l.bolts.map((b) => ({ ...b }));
  s.queue = l.queue.slice();
  s.boxes = [null, null];
  s.tray = [];
  s.flyers = [];
  s.trayPeak = 0;
  refill(s);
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
    traySize: traySizeFor(difficulty),
    sparks: [],
    moves: 0,
    tidy: 0,
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

export const boxPos = (k: number) => ({ x: 60 + k * 150, y: 22, w: 90, h: 58 });
export const trayPos = (k: number, size: number) => ({ x: W / 2 - (size * 40) / 2 + k * 40 + 20, y: 125 });

/** Take a bolt; returns false if it can't be taken. */
export function takeBolt(s: State, i: number): boolean {
  if (s.over || s.bannerT > 0 || !free(s.planks, s.bolts, i)) return false;
  const b = s.bolts[i];
  b.taken = true;
  s.moves++;
  s.events.push('pop');
  burst(s.sparks, b.x, b.y, COLORS[b.color], 6, 80);
  const plank = s.planks[b.plank];
  if (!s.bolts.some((o) => !o.taken && o.plank === b.plank)) {
    plank.gone = true;
    s.score += 20;
  }
  const k = s.boxes.findIndex((x) => x && x.color === b.color);
  if (k >= 0) {
    const box = s.boxes[k]!;
    box.filled++;
    s.score += 10;
    const p = boxPos(k);
    s.flyers.push({ x: b.x, y: b.y, tx: p.x + 18 + (box.filled - 1) * 27, ty: p.y + 38, color: b.color, t: 0 });
    if (box.filled >= BOX_SIZE) {
      s.boxes[k] = null;
      s.score += 30;
      s.events.push('select');
      refill(s);
    }
  } else {
    s.tray.push(b.color);
    s.trayPeak = Math.max(s.trayPeak, s.tray.length);
    const p = trayPos(s.tray.length - 1, s.traySize);
    s.flyers.push({ x: b.x, y: b.y, tx: p.x, ty: p.y, color: b.color, t: 0 });
    if (s.tray.length >= s.traySize) {
      loseRun(s, 'The spare tray is full');
      return true;
    }
  }
  if (s.bolts.every((o) => o.taken)) {
    if (s.trayPeak <= 2) s.tidy++;
    s.score += 100 + (s.traySize - s.trayPeak) * 20;
    nextLevel(s, LEVEL_COUNT, loadLevel);
  }
  return true;
}

export function boltAt(s: State, x: number, y: number): number {
  let best = -1;
  let bestLayer = -1;
  for (let i = 0; i < s.bolts.length; i++) {
    const b = s.bolts[i];
    if (b.taken || Math.hypot(b.x - x, b.y - y) > BOLT_R + 6) continue;
    const layer = s.planks[b.plank].layer;
    if (layer > bestLayer) {
      bestLayer = layer;
      best = i;
    }
  }
  return best;
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 200);
  for (const f of s.flyers) f.t = Math.min(1, f.t + dt * 4);
  s.flyers = s.flyers.filter((f) => f.t < 1);
  for (const p of s.planks) if (p.gone) p.fall += dt;
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  if (input.pointer.pressed) {
    const i = boltAt(s, input.pointer.x, input.pointer.y);
    if (i >= 0 && !takeBolt(s, i)) s.events.push('blip');
  }
}
