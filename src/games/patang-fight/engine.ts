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
/** Where your string is held, on your roof. */
export const ANCHOR = { x: 70, y: 560 };
export const SKY_TOP = 60;
export const SKY_BOT = 380;
const FLY = 150;
/** The pecha bar: a marker sweeps it and a tap in the zone saws. */
export const BAR = { x: 40, y: 470, w: 280, h: 22 };

export interface Kite {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  anchor: { x: number; y: number };
  cut: boolean;
  fall: number;
  tx: number;
  ty: number;
  retarget: number;
}

export interface Pecha {
  rival: Kite;
  mine: number;
  theirs: number;
  marker: number;
  dir: number;
  flash: number;
}

export interface State extends LevelState {
  random: () => number;
  autoPlay: boolean;
  me: Kite;
  rivals: Kite[];
  spawnT: number;
  toCut: number;
  cuts: number;
  totalCuts: number;
  perfects: number;
  hearts: number;
  pecha: Pecha | null;
  falling: Kite[];
  lostT: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function tune(d: DifficultySetting) {
  if (d === 'easy') return { hearts: 4, zone: 0.32, sweep: 0.8, saw: 0.07 };
  if (d === 'hard') return { hearts: 2, zone: 0.2, sweep: 1.15, saw: 0.11 };
  return { hearts: 3, zone: 0.26, sweep: 1, saw: 0.09 };
}

const COLORS = ['#ef4444', '#a855f7', '#f97316', '#0ea5e9', '#84cc16', '#ec4899', '#facc15'];

/** Rival roofs along the bottom and sides. */
const ROOFS = [
  { x: 300, y: 540 },
  { x: 350, y: 430 },
  { x: 200, y: 580 },
  { x: 10, y: 420 },
];

function kite(x: number, y: number, color: string, anchor: { x: number; y: number }): Kite {
  return { x, y, vx: 0, vy: 0, color, anchor, cut: false, fall: 0, tx: x, ty: y, retarget: 0 };
}

export function targetFor(index: number) {
  return 2 + Math.floor(index / 2);
}

export function loadLevel(s: State) {
  s.me = kite(140, 220, '#22c55e', ANCHOR);
  s.rivals = [];
  s.falling = [];
  s.pecha = null;
  s.spawnT = 0.6;
  s.cuts = 0;
  s.toCut = targetFor(s.levelIndex);
  s.lostT = 0;
  s.banner = `Roof ${s.levelIndex + 1}: cut ${s.toCut} kites`;
  s.bannerT = 1.1;
}

export function create(difficulty: DifficultySetting, random: () => number, start = 0): State {
  const s = {
    ...baseState(),
    difficulty,
    random,
    autoPlay: false,
    levelIndex: clamp(start, 0, LEVEL_COUNT - 1),
    reached: Math.max(0, start),
    cleared: 0,
    won: false,
    cause: '',
    hearts: tune(difficulty).hearts,
    totalCuts: 0,
    perfects: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

/** True when the two segments a-b and c-d cross. */
export function crosses(a: { x: number; y: number }, b: { x: number; y: number }, c: { x: number; y: number }, d: { x: number; y: number }) {
  const o = (p: { x: number; y: number }, q: { x: number; y: number }, r: { x: number; y: number }) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}

/** Rivals in flight at once grows with the level. */
function maxRivals(s: State) {
  return s.levelIndex < 3 ? 1 : s.levelIndex < 7 ? 2 : 3;
}

function spawn(s: State) {
  const roof = ROOFS[Math.floor(s.random() * ROOFS.length)];
  const k = kite(roof.x < W / 2 ? 40 : W - 40, SKY_TOP + s.random() * 80, COLORS[Math.floor(s.random() * COLORS.length)], roof);
  s.rivals.push(k);
}

function steerRival(s: State, k: Kite, dt: number) {
  k.retarget -= dt;
  if (k.retarget <= 0) {
    // Aim the string across yours: fly past a point on your string.
    const t = 0.4 + s.random() * 0.45;
    const mx = ANCHOR.x + (s.me.x - ANCHOR.x) * t;
    const my = ANCHOR.y + (s.me.y - ANCHOR.y) * t;
    k.tx = clamp(mx + (mx - k.anchor.x) * 0.4 + (s.random() - 0.5) * 60, 20, W - 20);
    k.ty = clamp(my + (my - k.anchor.y) * 0.4 + (s.random() - 0.5) * 60, SKY_TOP, SKY_BOT);
    k.retarget = 1.4 + s.random() * 1.5;
  }
  const speed = 46 + s.levelIndex * 5;
  const dx = k.tx - k.x;
  const dy = k.ty - k.y;
  const d = Math.hypot(dx, dy) || 1;
  k.vx += ((dx / d) * speed - k.vx) * Math.min(1, dt * 2);
  k.vy += ((dy / d) * speed - k.vy) * Math.min(1, dt * 2);
  k.x = clamp(k.x + k.vx * dt + Math.sin(s.time * 3 + k.anchor.x) * 10 * dt, 14, W - 14);
  k.y = clamp(k.y + k.vy * dt, SKY_TOP - 20, SKY_BOT);
}

/** Where the autopilot flies: put your kite so your string crosses a rival's. */
export function autoTarget(s: State) {
  const r = s.rivals[0];
  if (!r) return { x: 160, y: 200 };
  return { x: clamp(r.anchor.x + (r.x - r.anchor.x) * 0.7 - 30, 20, W - 20), y: clamp(r.y + 30, SKY_TOP, SKY_BOT) };
}

/** In a pecha: is the marker in the saw zone, and how close to its middle. */
export function zoneHit(s: State) {
  if (!s.pecha) return 0;
  const half = tune(s.difficulty).zone / 2 - s.levelIndex * 0.006;
  const off = Math.abs(s.pecha.marker - 0.5);
  if (off > half) return 0;
  return off < half / 3 ? 2 : 1;
}

function cutRival(s: State, k: Kite) {
  k.cut = true;
  s.rivals = s.rivals.filter((r) => r !== k);
  s.falling.push(k);
  s.cuts++;
  s.totalCuts++;
  s.score += 100;
  s.pecha = null;
  s.events.push('success');
  burst(s.sparks, k.x, k.y, k.color, 20, 140, s.random);
  s.banner = 'Bo kata!';
  s.bannerT = 0.7;
  if (s.cuts >= s.toCut) {
    s.score += 150 + s.hearts * 20;
    nextLevel(s, LEVEL_COUNT, loadLevel);
  }
}

function loseKite(s: State) {
  s.me.cut = true;
  s.falling.push({ ...s.me });
  s.pecha = null;
  s.hearts--;
  s.events.push('failure');
  s.banner = 'Your kite was cut!';
  s.bannerT = 0.9;
  if (s.hearts <= 0) {
    loseRun(s, 'Out of kites');
    return;
  }
  s.me = kite(140, 220, '#22c55e', ANCHOR);
  s.rivals = s.rivals.filter((r) => Math.hypot(r.x - s.me.x, r.y - s.me.y) > 60);
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 120);
  for (const f of s.falling) {
    f.fall += dt;
    f.y += 90 * dt;
    f.x += Math.sin(f.fall * 4) * 50 * dt + 25 * dt;
  }
  s.falling = s.falling.filter((f) => f.fall < 4);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    if (!s.pecha) return;
  }
  const t = tune(s.difficulty);
  // Fly your kite toward the pointer, or with the arrows.
  const me = s.me;
  let ax = 0;
  let ay = 0;
  if (s.autoPlay) {
    const g = autoTarget(s);
    ax = clamp((g.x - me.x) / 30, -1, 1);
    ay = clamp((g.y - me.y) / 30, -1, 1);
  } else if (input.pointer.down && input.pointer.y < SKY_BOT + 40 && !s.pecha) {
    ax = clamp((input.pointer.x - me.x) / 30, -1, 1);
    ay = clamp((input.pointer.y - me.y) / 30, -1, 1);
  } else {
    if (input.held.has('left')) ax -= 1;
    if (input.held.has('right')) ax += 1;
    if (input.held.has('up')) ay -= 1;
    if (input.held.has('down')) ay += 1;
  }
  const slow = s.pecha ? 0.35 : 1;
  me.x = clamp(me.x + ax * FLY * slow * dt + Math.sin(s.time * 2.3) * 6 * dt, 14, W - 14);
  me.y = clamp(me.y + ay * FLY * slow * dt, SKY_TOP, SKY_BOT);
  // Rivals.
  s.spawnT -= dt;
  if (s.spawnT <= 0 && s.rivals.length < maxRivals(s)) {
    spawn(s);
    s.spawnT = 2.2 - Math.min(1.2, s.levelIndex * 0.12);
  }
  for (const k of s.rivals) steerRival(s, k, dt * (s.pecha && s.pecha.rival !== k ? 1 : s.pecha ? 0.3 : 1));
  // A new pecha when strings cross.
  if (!s.pecha) {
    for (const k of s.rivals) {
      if (crosses(ANCHOR, me, k.anchor, k)) {
        s.pecha = { rival: k, mine: 0, theirs: 0, marker: 0, dir: 1, flash: 0 };
        s.events.push('whoosh');
        break;
      }
    }
  }
  const p = s.pecha;
  if (!p) return;
  p.flash = Math.max(0, p.flash - dt);
  const sweep = t.sweep * (1 + s.levelIndex * 0.05);
  p.marker += p.dir * sweep * dt;
  if (p.marker > 1) {
    p.marker = 2 - p.marker;
    p.dir = -1;
  }
  if (p.marker < 0) {
    p.marker = -p.marker;
    p.dir = 1;
  }
  p.theirs += (t.saw + s.levelIndex * 0.006) * dt;
  const tap = s.autoPlay ? zoneHit(s) === 2 : input.pressed.has('action') || input.pressed.has('action2') || (input.pointer.pressed && input.pointer.y > SKY_BOT);
  if (tap) {
    const hit = zoneHit(s);
    if (hit === 2) {
      p.mine += 0.34;
      s.perfects++;
      s.events.push('hit');
    } else if (hit === 1) {
      p.mine += 0.2;
      s.events.push('blip');
    } else {
      p.theirs += 0.12;
      p.flash = 0.3;
      s.events.push('failure');
    }
  }
  if (p.mine >= 1) cutRival(s, p.rival);
  else if (p.theirs >= 1) loseKite(s);
}
