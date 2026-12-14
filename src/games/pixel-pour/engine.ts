import type { DifficultySetting } from '@/types';
import { baseState } from '../_shared/arcade/kit';
import type { BaseState, Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { PAINTS, PICTURES } from './pictures';

/**
 * Pixel Pour: paint a pixel picture with paint cups that ride a belt around
 * it. Each cup paints the first unpainted pixel it faces, once per row or
 * column it passes, if that pixel is its colour. A cup that finishes a lap
 * with paint left waits in the tray. Overfill the tray and the run is over.
 */

export const W = 420;
export const H = 640;
export const N = 12;
export const PIC = 264;
export const CELL = PIC / N;
export const PIC_X = (W - PIC) / 2;
export const PIC_Y = 78;
/** Gap between the picture and the belt. */
export const GAP = 26;
export const BELT_X = PIC_X - GAP;
export const BELT_Y = PIC_Y - GAP;
export const BELT_SIDE = PIC + GAP * 2;
export const LAP = BELT_SIDE * 4;
export const SPACING = 34;
export const TRAY_Y = 448;
export const TRAY_SLOT = 52;
export const LANE_Y = 528;
export const LANE_W = 96;
export const CUP = 40;

export interface Config {
  slots: number;
  lanes: number;
  speed: number;
  /** Most cups on the belt at once. */
  belt: number;
  cupMin: number;
  cupMax: number;
  /** How far the dealt order strays from the paint-in order (in cups). */
  shuffle: number;
}

export const CONFIG: Record<DifficultySetting, Config> = {
  easy: { slots: 6, lanes: 3, speed: 150, belt: 6, cupMin: 10, cupMax: 18, shuffle: 1 },
  normal: { slots: 5, lanes: 3, speed: 175, belt: 5, cupMin: 8, cupMax: 14, shuffle: 2 },
  hard: { slots: 4, lanes: 4, speed: 200, belt: 5, cupMin: 6, cupMax: 12, shuffle: 3 },
};

export interface Cup {
  id: number;
  paint: string;
  amount: number;
  /** Distance along the belt, 0 at the entry corner (bottom left), going clockwise. */
  d: number;
  /** Line keys ("t3", "r7"...) already used this lap. */
  used: Set<string>;
}

export interface Shot {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  color: string;
  t: number;
}

export interface State extends BaseState {
  difficulty: DifficultySetting;
  cfg: Config;
  levelIndex: number;
  reached: number;
  /** Target paint letter per cell, row-major. */
  target: string[];
  painted: boolean[];
  left: number;
  lanes: Cup[][];
  belt: Cup[];
  tray: (Cup | null)[];
  shots: Shot[];
  sparks: Spark[];
  nextId: number;
  /** 'play', 'clear' (short pause before the next picture), 'lost'. */
  phase: 'play' | 'clear' | 'lost';
  phaseT: number;
  cleared: number;
  won: boolean;
  /** Pictures cleared without the tray ever filling past half. */
  tidy: number;
  trayPeak: number;
  totalShots: number;
  cause: string;
  random: () => number;
}

export const LEVEL_COUNT = PICTURES.length;

/**
 * Peels the picture from the outside in: each round takes every pixel that a
 * cup could reach right now. Returns the round number for every cell.
 */
export function peelOrder(): number[] {
  const layer = new Array<number>(N * N).fill(-1);
  let round = 0;
  let left = N * N;
  while (left > 0) {
    const take = new Set<number>();
    for (let i = 0; i < N; i++) for (const side of ['t', 'r', 'b', 'l'] as const) {
      const c = firstOpen(layer.map((v) => v >= 0), side, i);
      if (c >= 0) take.add(c);
    }
    for (const c of take) layer[c] = round;
    left -= take.size;
    round++;
  }
  return layer;
}

/** The first unpainted cell seen from a side along line i, or -1. */
export function firstOpen(painted: boolean[], side: 't' | 'r' | 'b' | 'l', i: number): number {
  for (let k = 0; k < N; k++) {
    let c: number;
    if (side === 't') c = k * N + i;
    else if (side === 'b') c = (N - 1 - k) * N + i;
    else if (side === 'l') c = i * N + k;
    else c = i * N + (N - 1 - k);
    if (!painted[c]) return c;
  }
  return -1;
}

function deal(s: State) {
  const { cfg, random } = s;
  const layer = peelOrder();
  // Every paint is split into cups, each cup takes the pixels it will paint
  // in peel order, and the cups are dealt to the lanes in about that order.
  const cups: { paint: string; amount: number; order: number }[] = [];
  const byPaint = new Map<string, number[]>();
  s.target.forEach((p, c) => {
    if (!byPaint.has(p)) byPaint.set(p, []);
    byPaint.get(p)!.push(layer[c]);
  });
  for (const [paint, layers] of byPaint) {
    layers.sort((a, b) => a - b);
    let i = 0;
    while (i < layers.length) {
      let size = cfg.cupMin + Math.floor(random() * (cfg.cupMax - cfg.cupMin + 1));
      if (layers.length - (i + size) < cfg.cupMin / 2) size = layers.length - i;
      const part = layers.slice(i, i + size);
      cups.push({ paint, amount: part.length, order: part[0] + part.length * 0.02 });
      i += size;
    }
  }
  cups.sort((a, b) => a.order - b.order);
  // A little shuffling so the order is a puzzle, not a list.
  for (let i = 0; i < cups.length; i++) {
    const j = Math.min(cups.length - 1, i + Math.floor(random() * (cfg.shuffle + 1)));
    [cups[i], cups[j]] = [cups[j], cups[i]];
  }
  s.lanes = Array.from({ length: cfg.lanes }, () => []);
  cups.forEach((c, i) => s.lanes[i % cfg.lanes].push({ id: s.nextId++, paint: c.paint, amount: c.amount, d: 0, used: new Set() }));
}

export function loadPicture(s: State) {
  const pic = PICTURES[s.levelIndex];
  s.target = pic.rows.join('').split('');
  s.painted = new Array<boolean>(N * N).fill(false);
  s.left = N * N;
  s.belt = [];
  s.tray = new Array<Cup | null>(s.cfg.slots).fill(null);
  s.shots = [];
  s.phase = 'play';
  s.phaseT = 0;
  s.trayPeak = 0;
  deal(s);
}

export function create(difficulty: DifficultySetting, random: () => number, start = 0): State {
  const s = {
    ...baseState(),
    difficulty,
    cfg: CONFIG[difficulty],
    levelIndex: Math.max(0, Math.min(LEVEL_COUNT - 1, start)),
    reached: Math.max(0, start),
    sparks: [],
    nextId: 1,
    cleared: 0,
    won: false,
    tidy: 0,
    totalShots: 0,
    cause: '',
    random,
  } as unknown as State;
  loadPicture(s);
  return s;
}

/** Where a cup at distance d sits, and which line it faces. */
export function beltSpot(d: number): { x: number; y: number; side: 't' | 'r' | 'b' | 'l'; line: number } {
  const m = ((d % LAP) + LAP) % LAP;
  const side = Math.floor(m / BELT_SIDE);
  const t = m - side * BELT_SIDE;
  let x: number;
  let y: number;
  let s: 't' | 'r' | 'b' | 'l';
  let along: number;
  if (side === 0) {
    // Up the left side, from the bottom.
    x = BELT_X;
    y = BELT_Y + BELT_SIDE - t;
    s = 'l';
    along = y - PIC_Y;
  } else if (side === 1) {
    x = BELT_X + t;
    y = BELT_Y;
    s = 't';
    along = x - PIC_X;
  } else if (side === 2) {
    x = BELT_X + BELT_SIDE;
    y = BELT_Y + t;
    s = 'r';
    along = y - PIC_Y;
  } else {
    x = BELT_X + BELT_SIDE - t;
    y = BELT_Y + BELT_SIDE;
    s = 'b';
    along = x - PIC_X;
  }
  const line = along >= 0 && along < PIC ? Math.floor(along / CELL) : -1;
  return { x, y, side: s, line };
}

export const cellCenter = (c: number) => ({ x: PIC_X + (c % N) * CELL + CELL / 2, y: PIC_Y + Math.floor(c / N) * CELL + CELL / 2 });

export const laneX = (s: State, i: number) => W / 2 + (i - (s.cfg.lanes - 1) / 2) * LANE_W;
export const slotX = (s: State, i: number) => W / 2 + (i - (s.cfg.slots - 1) / 2) * TRAY_SLOT;

/** Room at the belt's entry for one more cup. */
export function canLaunch(s: State): boolean {
  if (s.phase !== 'play' || s.belt.length >= s.cfg.belt) return false;
  return s.belt.every((c) => c.d >= SPACING);
}

function launch(s: State, cup: Cup) {
  cup.d = 0;
  cup.used = new Set();
  s.belt.push(cup);
  s.events.push('whoosh');
}

/** Sends the front cup of a lane onto the belt. */
export function sendLane(s: State, lane: number): boolean {
  const q = s.lanes[lane];
  if (!q || q.length === 0 || !canLaunch(s)) return false;
  launch(s, q.shift()!);
  return true;
}

/** Sends a waiting cup from the tray back onto the belt. */
export function sendTray(s: State, slot: number): boolean {
  const cup = s.tray[slot];
  if (!cup || !canLaunch(s)) return false;
  s.tray[slot] = null;
  launch(s, cup);
  return true;
}

function shoot(s: State, cup: Cup) {
  const spot = beltSpot(cup.d);
  if (spot.line < 0) return;
  const key = spot.side + spot.line;
  if (cup.used.has(key)) return;
  const c = firstOpen(s.painted, spot.side, spot.line);
  if (c < 0) return;
  cup.used.add(key);
  if (s.target[c] !== cup.paint) return;
  s.painted[c] = true;
  s.left--;
  cup.amount--;
  s.totalShots++;
  s.score += 10;
  const to = cellCenter(c);
  s.shots.push({ x0: spot.x, y0: spot.y, x1: to.x, y1: to.y, color: PAINTS[cup.paint].color, t: 0 });
  if (s.shots.length > 40) s.shots.shift();
  s.events.push('pop');
}

function trayCount(s: State) {
  return s.tray.filter(Boolean).length;
}

function finishPicture(s: State) {
  s.phase = 'clear';
  s.phaseT = 1.4;
  s.cleared++;
  const spare = s.cfg.slots - s.trayPeak;
  if (s.trayPeak <= Math.floor(s.cfg.slots / 2)) s.tidy++;
  s.score += 500 + spare * 50;
  s.events.push('levelComplete');
  burst(s.sparks, W / 2, PIC_Y + PIC / 2, '#facc15', 40, 260);
}

export function update(s: State, dt: number, input: Input) {
  if (s.over) return;
  updateSparks(s.sparks, dt, 300);
  for (const sh of s.shots) sh.t += dt;
  s.shots = s.shots.filter((sh) => sh.t < 0.3);

  if (s.phase === 'clear') {
    s.phaseT -= dt;
    if (s.phaseT > 0) return;
    if (s.levelIndex >= LEVEL_COUNT - 1) {
      s.won = true;
      s.over = true;
      return;
    }
    s.levelIndex++;
    s.reached = Math.max(s.reached, s.levelIndex);
    loadPicture(s);
    return;
  }
  if (s.phase === 'lost') {
    s.phaseT -= dt;
    if (s.phaseT <= 0) {
      s.over = true;
      s.events.push('gameOver');
    }
    return;
  }

  // Taps on lanes and tray slots.
  const ptr = input.pointer;
  if (ptr.pressed) {
    let sent = false;
    let tapped = false;
    for (let i = 0; i < s.cfg.lanes; i++) {
      if (Math.abs(ptr.x - laneX(s, i)) < LANE_W / 2 - 4 && ptr.y > LANE_Y - 10 && ptr.y < H - 6) {
        tapped = true;
        sent = sendLane(s, i);
      }
    }
    for (let i = 0; i < s.cfg.slots; i++) {
      if (Math.abs(ptr.x - slotX(s, i)) < TRAY_SLOT / 2 && Math.abs(ptr.y - TRAY_Y) < TRAY_SLOT / 2) {
        tapped = true;
        sent = sendTray(s, i);
      }
    }
    if (tapped && !sent) s.events.push('blip');
  }
  // Keys 1-4 send a lane, too.
  for (const [i, a] of (['action', 'action2', 'action3', 'action4'] as const).entries()) if (input.pressed.has(a)) sendLane(s, i);

  // Move the belt and paint.
  const step = s.cfg.speed * dt;
  for (let i = s.belt.length - 1; i >= 0; i--) {
    const cup = s.belt[i];
    const before = cup.d;
    // Small steps so no row or column is skipped.
    let moved = 0;
    while (moved < step) {
      const m = Math.min(CELL / 3, step - moved);
      cup.d += m;
      moved += m;
      if (cup.d >= LAP) break;
      shoot(s, cup);
      if (cup.amount <= 0) break;
    }
    if (cup.amount <= 0) {
      s.belt.splice(i, 1);
      const at = beltSpot(cup.d);
      burst(s.sparks, at.x, at.y, PAINTS[cup.paint].color, 10, 120);
      s.events.push('coin');
      continue;
    }
    if (cup.d >= LAP && before < LAP) {
      s.belt.splice(i, 1);
      const free = s.tray.indexOf(null);
      if (free < 0) {
        s.phase = 'lost';
        s.phaseT = 1.2;
        s.cause = 'The tray overflowed!';
        s.events.push('failure');
        return;
      }
      s.tray[free] = cup;
      s.trayPeak = Math.max(s.trayPeak, trayCount(s));
      s.events.push('tick');
    }
  }
  if (s.left === 0) {
    finishPicture(s);
    return;
  }
  // Stuck: nothing left to send and nothing moving.
  if (s.belt.length === 0 && s.lanes.every((l) => l.length === 0) && trayCount(s) === 0) {
    s.phase = 'lost';
    s.phaseT = 1.2;
    s.cause = 'Out of paint!';
    s.events.push('failure');
  }
}

/** Cups the player could send right now (front of each lane, then tray). */
export function choices(s: State): { kind: 'lane' | 'tray'; index: number; cup: Cup }[] {
  const out: { kind: 'lane' | 'tray'; index: number; cup: Cup }[] = [];
  s.lanes.forEach((l, i) => l.length && out.push({ kind: 'lane', index: i, cup: l[0] }));
  s.tray.forEach((c, i) => c && out.push({ kind: 'tray', index: i, cup: c }));
  return out;
}

/** Pixels a cup of this paint could paint right now, from any side. */
export function reachable(s: State, paint: string): number {
  const seen = new Set<number>();
  for (let i = 0; i < N; i++)
    for (const side of ['t', 'r', 'b', 'l'] as const) {
      const c = firstOpen(s.painted, side, i);
      if (c >= 0 && s.target[c] === paint) seen.add(c);
    }
  return seen.size;
}
