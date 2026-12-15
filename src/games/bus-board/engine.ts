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
export const COLS = 6;
export const CELL = 54;
export const GRID_X = (W - COLS * CELL) / 2;
export const GRID_Y = 200;
export const SEATS = 3;
export const LEVEL_COUNT = 15;
export const COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#facc15', '#a855f7', '#f97316', '#ec4899'];

export interface Rider {
  c: number;
  r: number;
  color: number;
  gone: boolean;
}

export interface Level {
  rows: number;
  riders: Rider[];
  /** Cells with a flower bed nobody can walk through, as c + r * COLS. */
  beds: number[];
  buses: number[];
}

export interface Walker {
  x: number;
  y: number;
  tx: number;
  ty: number;
  t: number;
  color: number;
}

export interface State extends LevelState {
  random: () => number;
  benchSize: number;
  rows: number;
  riders: Rider[];
  beds: number[];
  buses: number[];
  /** Current bus colour and seats taken, or null while the next one pulls in. */
  bus: { color: number; filled: number } | null;
  busX: number;
  bench: number[];
  walkers: Walker[];
  sparks: Spark[];
  moves: number;
  benchPeak: number;
  calm: number;
  busesFilled: number;
  banner: string;
  bannerT: number;
}

export const benchSizeFor = (d: DifficultySetting) => (d === 'easy' ? 7 : d === 'hard' ? 4 : 5);

/** True when a rider can walk out through empty cells to the road at the top. */
export function canLeave(rows: number, riders: Rider[], beds: number[], i: number): boolean {
  const me = riders[i];
  if (me.gone) return false;
  const busy = new Set<number>(beds);
  for (const o of riders) if (!o.gone) busy.add(o.c + o.r * COLS);
  const seen = new Set<number>([me.c + me.r * COLS]);
  const stack: [number, number][] = [[me.c, me.r]];
  while (stack.length) {
    const [c, r] = stack.pop()!;
    if (r === 0) return true;
    for (const [dc, dr] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
      const nc = c + dc;
      const nr = r + dr;
      const key = nc + nr * COLS;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= rows || seen.has(key) || busy.has(key)) continue;
      seen.add(key);
      stack.push([nc, nr]);
    }
  }
  return false;
}

export function buildLevel(index: number, variant: number): Level {
  const random = createRng(`bus-board-${index}-${variant}`).next;
  const rows = Math.min(4 + Math.floor(index / 3), 7);
  const nColors = Math.min(2 + Math.floor(index / 2), 7);
  const cells: number[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) cells.push(c + r * COLS);
  for (let k = cells.length - 1; k > 0; k--) {
    const j = Math.floor(random() * (k + 1));
    [cells[k], cells[j]] = [cells[j], cells[k]];
  }
  const nBeds = Math.min(Math.floor(index / 3), 4);
  const beds = cells.filter((cell) => cell >= COLS).slice(0, nBeds);
  const open = cells.filter((cell) => !beds.includes(cell));
  const fill = 0.7 + Math.min(index, 10) * 0.025;
  const count = Math.max(6, Math.floor((open.length * fill) / SEATS) * SEATS);
  const colors: number[] = [];
  for (let k = 0; k < count / SEATS; k++) {
    const color = k < nColors ? k : Math.floor(random() * nColors);
    colors.push(color, color, color);
  }
  for (let k = colors.length - 1; k > 0; k--) {
    const j = Math.floor(random() * (k + 1));
    [colors[k], colors[j]] = [colors[j], colors[k]];
  }
  const riders = open.slice(0, count).map((cell, k) => ({ c: cell % COLS, r: Math.floor(cell / COLS), color: colors[k], gone: false }));
  // Buses come in a shuffled order of the same colours.
  const tally = new Map<number, number>();
  for (const color of colors) tally.set(color, (tally.get(color) ?? 0) + 1);
  const order: number[] = [];
  for (const [color, n] of tally) for (let k = 0; k < n / SEATS; k++) order.push(color);
  for (let k = order.length - 1; k > 0; k--) {
    const j = Math.floor(random() * (k + 1));
    [order[k], order[j]] = [order[j], order[k]];
  }
  return { rows, riders, beds, buses: order };
}

/** The rider a careful player taps next, or -1. */
export function bestMove(rows: number, riders: Rider[], beds: number[], bus: number | null, buses: number[], bench: number[], benchSize: number): number {
  let best = -1;
  let bestScore = -Infinity;
  for (let i = 0; i < riders.length; i++) {
    if (!canLeave(rows, riders, beds, i)) continue;
    const color = riders[i].color;
    let score: number;
    if (color === bus) score = 100;
    else {
      if (bench.length >= benchSize - 1) continue;
      const soon = buses.indexOf(color);
      const waiting = bench.filter((b) => b === color).length;
      score = (soon < 0 ? -60 : -soon * 6) + waiting * 4;
    }
    score += riders[i].r;
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return best;
}

/** Plays a level with bestMove; true if every rider gets a seat. */
export function solves(level: Level, benchSize: number): boolean {
  const riders = level.riders.map((r) => ({ ...r }));
  const buses = level.buses.slice();
  const bench: number[] = [];
  let bus: { color: number; filled: number } | null = null;
  const arrive = () => {
    while (!bus && buses.length) {
      const color = buses.shift()!;
      let filled = 0;
      for (let k = bench.length - 1; k >= 0 && filled < SEATS; k--) {
        if (bench[k] === color) {
          bench.splice(k, 1);
          filled++;
        }
      }
      bus = filled >= SEATS ? null : { color, filled };
    }
  };
  arrive();
  for (let step = 0; step < 200; step++) {
    if (riders.every((r) => r.gone)) return bench.length === 0;
    const current = bus as { color: number; filled: number } | null;
    const i = bestMove(level.rows, riders, level.beds, current ? current.color : null, buses, bench, benchSize);
    if (i < 0) return false;
    riders[i].gone = true;
    if (current && riders[i].color === current.color) {
      current.filled++;
      if (current.filled >= SEATS) {
        bus = null;
        arrive();
      }
    } else {
      bench.push(riders[i].color);
      if (bench.length >= benchSize) return false;
    }
  }
  return false;
}

const cache = new Map<string, Level>();
export function level(index: number, benchSize: number): Level {
  const key = `${index}-${benchSize}`;
  if (!cache.has(key)) {
    let found = buildLevel(index, 0);
    for (let v = 0; v < 250; v++) {
      const l = buildLevel(index, v);
      if (solves(l, benchSize)) {
        found = l;
        break;
      }
    }
    cache.set(key, found);
  }
  return cache.get(key)!;
}

export const cellPos = (c: number, r: number) => ({ x: GRID_X + c * CELL + CELL / 2, y: GRID_Y + r * CELL + CELL / 2 });
export const benchPos = (k: number, size: number) => ({ x: W / 2 - (size * 40) / 2 + k * 40 + 20, y: 150 });
export const BUS_Y = 62;
export const seatPos = (k: number, busX: number) => ({ x: busX - 40 + k * 40, y: BUS_Y });

function arrive(s: State) {
  while (!s.bus && s.buses.length) {
    const color = s.buses.shift()!;
    const bus = { color, filled: 0 };
    for (let k = s.bench.length - 1; k >= 0 && bus.filled < SEATS; k--) {
      if (s.bench[k] === color) {
        s.bench.splice(k, 1);
        bus.filled++;
      }
    }
    s.busX = -120;
    if (bus.filled >= SEATS) {
      s.busesFilled++;
      s.score += 30;
      continue;
    }
    s.bus = bus;
  }
}

export function loadLevel(s: State) {
  const l = level(s.levelIndex, s.benchSize);
  s.rows = l.rows;
  s.riders = l.riders.map((r) => ({ ...r }));
  s.beds = l.beds.slice();
  s.buses = l.buses.slice();
  s.bus = null;
  s.bench = [];
  s.walkers = [];
  s.benchPeak = 0;
  arrive(s);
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
    benchSize: benchSizeFor(difficulty),
    sparks: [],
    moves: 0,
    calm: 0,
    busesFilled: 0,
    busX: W / 2,
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

/** Sends a rider out; false if they can't leave yet. */
export function board(s: State, i: number): boolean {
  if (s.over || s.bannerT > 0 || !canLeave(s.rows, s.riders, s.beds, i)) return false;
  const rider = s.riders[i];
  rider.gone = true;
  s.moves++;
  const from = cellPos(rider.c, rider.r);
  if (s.bus && s.bus.color === rider.color) {
    const seat = seatPos(s.bus.filled, W / 2);
    s.walkers.push({ x: from.x, y: from.y, tx: seat.x, ty: seat.y, t: 0, color: rider.color });
    s.bus.filled++;
    s.score += 10;
    s.events.push('pop');
    if (s.bus.filled >= SEATS) {
      s.busesFilled++;
      s.score += 30;
      s.events.push('coin');
      burst(s.sparks, W / 2, BUS_Y, COLORS[rider.color], 14, 140, s.random);
      s.bus = null;
      arrive(s);
    }
  } else {
    const spot = benchPos(s.bench.length, s.benchSize);
    s.walkers.push({ x: from.x, y: from.y, tx: spot.x, ty: spot.y, t: 0, color: rider.color });
    s.bench.push(rider.color);
    s.benchPeak = Math.max(s.benchPeak, s.bench.length);
    s.events.push('click');
    if (s.bench.length >= s.benchSize) {
      loseRun(s, 'The bench is full');
      return true;
    }
  }
  if (s.riders.every((r) => r.gone) && s.bench.length === 0) {
    s.score += 100 + (s.benchSize - s.benchPeak) * 20;
    if (s.benchPeak <= 1) s.calm++;
    nextLevel(s, LEVEL_COUNT, loadLevel);
  }
  return true;
}

export function riderAt(s: State, x: number, y: number): number {
  const c = Math.floor((x - GRID_X) / CELL);
  const r = Math.floor((y - GRID_Y) / CELL);
  return s.riders.findIndex((o) => !o.gone && o.c === c && o.r === r);
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 200);
  for (const w of s.walkers) w.t = Math.min(1, w.t + dt * 3);
  s.walkers = s.walkers.filter((w) => w.t < 1);
  s.busX += (W / 2 - s.busX) * Math.min(1, dt * 6);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  if (input.pointer.pressed) {
    const i = riderAt(s, input.pointer.x, input.pointer.y);
    if (i >= 0 && !board(s, i)) s.events.push('blip');
  }
}
