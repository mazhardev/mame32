import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';

export const W = 360;
export const H = 600;
export const LEVEL_COUNT = 10;
export const RING = { x: 180, y: 320, r: 150 };
/** After a while the ring starts to shrink so no bout stalls. */
const SHRINK_AFTER = 7;
const MIN_R = 80;
export const R = 24;
const SPIN = 2.7;
const DASH = 300;
const DAMP = 2.6;
const COOL = 0.42;
export const ONE_BTN = { x: 40, y: 200, w: 280, h: 70 };
export const TWO_BTN = { x: 40, y: 300, w: 280, h: 70 };

export type Mode = 'pick' | 'cpu' | 'duo';

export interface Wrestler {
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  spin: number;
  cool: number;
  mass: number;
  color: string;
  belt: string;
  out: boolean;
}

export interface Rival {
  name: string;
  color: string;
  belt: string;
  mass: number;
  aim: number;
  wait: number;
}

export const RIVALS: Rival[] = [
  { name: 'Little Mochi', color: '#fbcfe8', belt: '#db2777', mass: 0.85, aim: 0.75, wait: 0.5 },
  { name: 'Big Dumpling', color: '#fde68a', belt: '#b45309', mass: 0.9, aim: 0.7, wait: 0.45 },
  { name: 'Rice Ball', color: '#e5e7eb', belt: '#111827', mass: 0.92, aim: 0.65, wait: 0.4 },
  { name: 'Thunder Belly', color: '#c7d2fe', belt: '#4338ca', mass: 0.95, aim: 0.6, wait: 0.35 },
  { name: 'Mountain', color: '#d6d3d1', belt: '#57534e', mass: 1, aim: 0.55, wait: 0.35 },
  { name: 'Iron Tummy', color: '#cbd5e1', belt: '#0f172a', mass: 0.98, aim: 0.5, wait: 0.3 },
  { name: 'Cherry Storm', color: '#fecdd3', belt: '#be123c', mass: 1, aim: 0.46, wait: 0.26 },
  { name: 'Boulder', color: '#a8a29e', belt: '#44403c', mass: 1.03, aim: 0.42, wait: 0.26 },
  { name: 'Tsunami', color: '#bae6fd', belt: '#0369a1', mass: 1.05, aim: 0.38, wait: 0.22 },
  { name: 'The Grand Champ', color: '#fef08a', belt: '#a16207', mass: 1.08, aim: 0.34, wait: 0.2 },
];

export interface State extends LevelState {
  random: () => number;
  autoPlay: boolean;
  mode: Mode;
  p1: Wrestler;
  p2: Wrestler;
  rounds: [number, number];
  /** Two player mode: matches won by each side. */
  tally: [number, number];
  hearts: number;
  pauseT: number;
  roundT: number;
  thinkT: number;
  pushOuts: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function tune(d: DifficultySetting) {
  if (d === 'easy') return { hearts: 3, skill: 0.7 };
  if (d === 'hard') return { hearts: 2, skill: 1.05 };
  return { hearts: 3, skill: 0.88 };
}

export function rival(s: State) {
  return RIVALS[s.levelIndex];
}

function wrestler(x: number, y: number, a: number, spin: number, mass: number, color: string, belt: string): Wrestler {
  return { x, y, vx: 0, vy: 0, a, spin, cool: 0, mass, color, belt, out: false };
}

export function startRound(s: State) {
  const spin = SPIN * (0.85 + s.random() * 0.3);
  s.p1 = wrestler(RING.x, RING.y + 60, -Math.PI / 2 + (s.random() - 0.5), spin, 1, '#fcd9b6', '#2563eb');
  const r = rival(s);
  const duo = s.mode === 'duo';
  s.p2 = wrestler(RING.x, RING.y - 60, Math.PI / 2 + (s.random() - 0.5), -spin, duo ? 1 : r.mass, duo ? '#f5c79b' : r.color, duo ? '#dc2626' : r.belt);
  s.pauseT = 0.8;
  s.roundT = 0;
}

export function loadLevel(s: State) {
  s.rounds = [0, 0];
  startRound(s);
  if (s.mode === 'cpu') {
    s.banner = `Bout ${s.levelIndex + 1}: ${rival(s).name}`;
    s.bannerT = 1.2;
  }
}

export function create(difficulty: DifficultySetting, random: () => number, start = 0): State {
  const s = {
    ...baseState(),
    difficulty,
    random,
    autoPlay: false,
    mode: 'pick',
    levelIndex: clamp(start, 0, LEVEL_COUNT - 1),
    reached: Math.max(0, start),
    cleared: 0,
    won: false,
    cause: '',
    hearts: tune(difficulty).hearts,
    tally: [0, 0],
    thinkT: 0,
    pushOuts: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

export function pickMode(s: State, mode: 'cpu' | 'duo') {
  s.mode = mode;
  loadLevel(s);
  if (mode === 'duo') {
    s.banner = 'Blue: A or left side · Red: L or right side';
    s.bannerT = 1.6;
  }
}

function dash(s: State, w: Wrestler) {
  if (w.cool > 0 || w.out) return;
  w.vx += Math.cos(w.a) * DASH;
  w.vy += Math.sin(w.a) * DASH;
  w.cool = COOL;
  // Each shove flips the way you turn, so you can line up again quickly.
  w.spin = -w.spin;
  s.events.push('whoosh');
}

export function ringR(s: State) {
  return Math.max(MIN_R, RING.r - Math.max(0, s.roundT - SHRINK_AFTER) * 6);
}

function distOut(s: State, w: Wrestler) {
  return ringR(s) - Math.hypot(w.x - RING.x, w.y - RING.y);
}

/** Is w facing the other wrestler within a cone? */
export function facing(w: Wrestler, o: Wrestler, cone: number) {
  const want = Math.atan2(o.y - w.y, o.x - w.x);
  let d = want - w.a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d) < cone;
}

/** A computer wrestler decides whether to shove now. */
export function wantsDash(s: State, w: Wrestler, o: Wrestler, cone: number) {
  if (w.cool > 0) return false;
  // Never shove straight out of the ring.
  const nx = w.x + Math.cos(w.a) * 70;
  const ny = w.y + Math.sin(w.a) * 70;
  const outward = Math.hypot(nx - RING.x, ny - RING.y) > ringR(s) - 10;
  if (facing(w, o, cone)) return !outward || Math.hypot(o.x - w.x, o.y - w.y) < 80;
  // Near the edge and facing the middle: step back in.
  const toCenter = Math.atan2(RING.y - w.y, RING.x - w.x);
  let d = toCenter - w.a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return distOut(s, w) < 45 && Math.abs(d) < 0.4;
}

function collide(s: State) {
  const a = s.p1;
  const b = s.p2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  if (d >= R * 2 || d === 0) return;
  const nx = dx / d;
  const ny = dy / d;
  const over = R * 2 - d;
  const tm = a.mass + b.mass;
  a.x -= nx * over * (b.mass / tm);
  a.y -= ny * over * (b.mass / tm);
  b.x += nx * over * (a.mass / tm);
  b.y += ny * over * (a.mass / tm);
  const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
  if (rel <= 0) return;
  const j = (1.6 * rel) / tm;
  a.vx -= j * b.mass * nx;
  a.vy -= j * b.mass * ny;
  b.vx += j * a.mass * nx;
  b.vy += j * a.mass * ny;
  if (rel > 120) {
    s.events.push('hit');
    burst(s.sparks, (a.x + b.x) / 2, (a.y + b.y) / 2, '#fef3c7', 8, 100, s.random);
  }
}

function endRound(s: State, winner: 0 | 1) {
  s.rounds[winner]++;
  const duo = s.mode === 'duo';
  if (winner === 0 && !duo) {
    s.pushOuts++;
    s.score += 60;
  }
  s.events.push(winner === 0 || duo ? 'success' : 'failure');
  s.banner = duo ? `${winner === 0 ? 'Blue' : 'Red'} wins the round` : winner === 0 ? 'Pushed out!' : `${rival(s).name} wins the round`;
  s.bannerT = 1;
  if (s.rounds[winner] < 2) {
    startRound(s);
    return;
  }
  if (duo) {
    s.tally[winner]++;
    s.banner = `${winner === 0 ? 'Blue' : 'Red'} wins the bout! ${s.tally[0]}-${s.tally[1]}`;
    s.bannerT = 1.6;
    s.rounds = [0, 0];
    startRound(s);
    return;
  }
  if (winner === 0) {
    s.score += 150 + s.hearts * 20;
    nextLevel(s, LEVEL_COUNT, loadLevel);
    return;
  }
  s.hearts--;
  if (s.hearts <= 0) {
    loseRun(s, `${rival(s).name} won the bout`);
    return;
  }
  loadLevel(s);
  s.banner = 'Lost the bout, try again';
}

function inside(b: { x: number; y: number; w: number; h: number }, x: number, y: number) {
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 0);
  if (s.over) return;
  if (s.mode === 'pick') {
    if (s.autoPlay || input.keys.has('1') || (input.pointer.pressed && inside(ONE_BTN, input.pointer.x, input.pointer.y))) pickMode(s, 'cpu');
    else if (input.keys.has('2') || (input.pointer.pressed && inside(TWO_BTN, input.pointer.x, input.pointer.y))) pickMode(s, 'duo');
    return;
  }
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  const duo = s.mode === 'duo';
  // Buttons: one each. Touches on the left half are blue, right half red.
  let b1 = input.keys.has('a') || input.pressed.has('action') || input.pressed.has('left');
  let b2 = input.keys.has('l') || input.pressed.has('action2') || input.pressed.has('right');
  if (input.pointer.pressed) {
    if (!duo || input.pointer.x < W / 2) b1 = true;
    else b2 = true;
  }
  if (!duo) b1 = b1 || input.keys.has('l') || input.pressed.has('action2');
  if (s.autoPlay) b1 = wantsDash(s, s.p1, s.p2, 0.18);
  for (const w of [s.p1, s.p2]) {
    w.a += w.spin * dt;
    w.cool = Math.max(0, w.cool - dt);
  }
  if (s.pauseT > 0) {
    s.pauseT -= dt;
    return;
  }
  if (b1) dash(s, s.p1);
  if (duo) {
    if (b2) dash(s, s.p2);
  } else {
    const r = rival(s);
    const skill = tune(s.difficulty).skill;
    s.thinkT -= dt;
    if (s.thinkT <= 0 && wantsDash(s, s.p2, s.p1, (r.aim / skill) * 0.85)) {
      dash(s, s.p2);
      s.thinkT = r.wait / skill + s.random() * 0.2;
    }
  }
  for (const w of [s.p1, s.p2]) {
    const k = Math.exp(-DAMP * dt);
    w.vx *= k;
    w.vy *= k;
    w.x += w.vx * dt;
    w.y += w.vy * dt;
  }
  collide(s);
  s.roundT += dt;
  const out1 = distOut(s, s.p1) < 0;
  const out2 = distOut(s, s.p2) < 0;
  if (out1 || out2) {
    if (out1) s.p1.out = true;
    if (out2) s.p2.out = true;
    endRound(s, out2 && !out1 ? 0 : out1 && !out2 ? 1 : distOut(s, s.p1) > distOut(s, s.p2) ? 0 : 1);
  }
}
