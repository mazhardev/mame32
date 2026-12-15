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
/** Screen y of the water surface when the camera is at the top. */
export const SURF = 110;
const SIDE_SPEED = 240;
const DROP = 170;
export const HOOK_R = 8;

export type Phase = 'shop' | 'down' | 'up';
export type UpgradeKey = 'line' | 'hook' | 'guard';

export interface Fish {
  x: number;
  d: number;
  vx: number;
  r: number;
  kind: number;
  value: number;
  caught: boolean;
}

export interface Kind {
  name: string;
  color: string;
  r: number;
  value: number;
}

export const KINDS: Kind[] = [
  { name: 'Sprat', color: '#93c5fd', r: 9, value: 1 },
  { name: 'Sunny', color: '#fbbf24', r: 11, value: 2 },
  { name: 'Stripe', color: '#34d399', r: 13, value: 4 },
  { name: 'Big Red', color: '#f87171', r: 15, value: 7 },
  { name: 'Moonfin', color: '#c4b5fd', r: 16, value: 11 },
  { name: 'Glowjaw', color: '#22d3ee', r: 18, value: 16 },
];

export interface Spot {
  name: string;
  depth: number;
  quota: number;
  fish: number;
}

export const SPOTS: Spot[] = [
  { name: 'Village Pond', depth: 500, quota: 25, fish: 22 },
  { name: 'Reed Lake', depth: 650, quota: 45, fish: 26 },
  { name: 'Old Pier', depth: 800, quota: 75, fish: 30 },
  { name: 'Lighthouse Bay', depth: 950, quota: 120, fish: 34 },
  { name: 'Kelp Forest', depth: 1100, quota: 180, fish: 38 },
  { name: 'Coral Shelf', depth: 1250, quota: 260, fish: 42 },
  { name: 'Shipwreck Drop', depth: 1400, quota: 360, fish: 46 },
  { name: 'Blue Hole', depth: 1550, quota: 620, fish: 50 },
  { name: 'Twilight Trench', depth: 1700, quota: 480, fish: 54 },
  { name: 'The Abyss', depth: 1850, quota: 780, fish: 58 },
];

export interface State extends LevelState {
  random: () => number;
  autoPlay: boolean;
  phase: Phase;
  hx: number;
  hd: number;
  cam: number;
  fish: Fish[];
  hooked: Fish[];
  /** Guards left this cast: bumps on the way down that don't end the drop. */
  guards: number;
  up: Record<UpgradeKey, number>;
  coins: number;
  haul: number;
  casts: number;
  hearts: number;
  totalFish: number;
  bestCast: number;
  lastCast: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function tune(d: DifficultySetting) {
  if (d === 'easy') return { hearts: 3, casts: 6, quota: 0.85 };
  if (d === 'hard') return { hearts: 2, casts: 5, quota: 1.15 };
  return { hearts: 3, casts: 5, quota: 1 };
}

export function spot(s: State) {
  return SPOTS[s.levelIndex];
}

export function quota(s: State) {
  return Math.round(spot(s).quota * tune(s.difficulty).quota);
}

export function lineLength(s: State) {
  return 340 + s.up.line * 160;
}

export function capacity(s: State) {
  return 3 + s.up.hook * 2;
}

export function upgradeCost(s: State, k: UpgradeKey) {
  const lv = s.up[k];
  if (k === 'line') return Math.round(12 * Math.pow(1.55, lv));
  if (k === 'hook') return Math.round(15 * Math.pow(1.6, lv));
  return Math.round(20 * Math.pow(1.7, lv));
}

export function buy(s: State, k: UpgradeKey) {
  if (s.phase !== 'shop') return false;
  const c = upgradeCost(s, k);
  if (s.coins < c) {
    s.events.push('failure');
    return false;
  }
  s.coins -= c;
  s.up[k]++;
  s.events.push('powerup');
  return true;
}

function kindFor(d: number, random: () => number) {
  const band = clamp(Math.floor(d / 300 + random() * 1.2 - 0.2), 0, KINDS.length - 1);
  return band;
}

function stock(s: State) {
  const sp = spot(s);
  s.fish = [];
  for (let k = 0; k < sp.fish; k++) {
    const d = 70 + s.random() * (sp.depth - 70);
    const kind = kindFor(d, s.random);
    const K = KINDS[kind];
    const speed = 30 + s.random() * 50 + kind * 8;
    s.fish.push({
      x: 20 + s.random() * (W - 40),
      d,
      vx: s.random() < 0.5 ? -speed : speed,
      r: K.r,
      kind,
      value: Math.round(K.value * (1 + d / 900)),
      caught: false,
    });
  }
}

export function loadLevel(s: State) {
  s.phase = 'shop';
  s.haul = 0;
  s.casts = tune(s.difficulty).casts;
  s.hd = 0;
  s.cam = 0;
  s.hx = W / 2;
  s.hooked = [];
  s.lastCast = 0;
  s.banner = `${spot(s).name}: land ${quota(s)} coins of fish`;
  s.bannerT = 1.4;
}

export function create(difficulty: DifficultySetting, random: () => number, start = 0): State {
  const begin = clamp(start, 0, LEVEL_COUNT - 1);
  const s = {
    ...baseState(),
    difficulty,
    random,
    autoPlay: false,
    levelIndex: begin,
    reached: Math.max(0, start),
    cleared: 0,
    won: false,
    cause: '',
    fish: [],
    guards: 0,
    // Starting later in the campaign comes with the gear you would have by then.
    up: { line: Math.floor(begin * 1.1), hook: Math.floor(begin * 0.75), guard: Math.floor(begin * 0.4) },
    coins: 0,
    hearts: tune(difficulty).hearts,
    totalFish: 0,
    bestCast: 0,
    sparks: [],
  } as unknown as State;
  loadLevel(s);
  return s;
}

export function cast(s: State) {
  if (s.phase !== 'shop' || s.casts <= 0) return;
  stock(s);
  s.casts--;
  s.phase = 'down';
  s.hd = 0;
  s.hooked = [];
  s.guards = 1 + s.up.guard;
  s.events.push('whoosh');
}

export function maxDepth(s: State) {
  return Math.min(lineLength(s), spot(s).depth);
}

export function screenY(s: State, d: number) {
  return SURF + d - s.cam;
}

function touching(s: State, f: Fish) {
  return !f.caught && Math.abs(f.x - s.hx) < f.r + HOOK_R && Math.abs(f.d - s.hd) < f.r * 0.7 + HOOK_R;
}

function hook(s: State, f: Fish) {
  f.caught = true;
  s.hooked.push(f);
  s.events.push('pop');
  burst(s.sparks, f.x, screenY(s, f.d), '#e0f2fe', 6, 80, s.random);
}

function landCatch(s: State) {
  const value = s.hooked.reduce((a, f) => a + f.value, 0);
  s.coins += value;
  s.haul += value;
  s.score += value;
  s.totalFish += s.hooked.length;
  s.bestCast = Math.max(s.bestCast, value);
  s.lastCast = value;
  s.phase = 'shop';
  s.hd = 0;
  s.events.push(value > 0 ? 'coin' : 'blip');
  if (s.haul >= quota(s)) {
    s.events.push('levelComplete');
    s.score += 50 + s.casts * 15;
    nextLevel(s, LEVEL_COUNT, loadLevel);
    return;
  }
  if (s.casts <= 0) {
    s.hearts--;
    if (s.hearts <= 0) {
      loseRun(s, `Out of casts at ${spot(s).name}`);
      return;
    }
    s.events.push('failure');
    const short = quota(s) - s.haul;
    loadLevel(s);
    s.banner = `Short by ${short} coins. New day, try again`;
    s.bannerT = 1.6;
    return;
  }
  s.banner = `${s.hooked.length} fish for ${value} coins`;
  s.bannerT = 1;
}

/** Autopilot: x to aim for. On the way down keep clear, on the way up chase fish. */
export function autoTarget(s: State) {
  const ahead = s.fish.filter((f) => !f.caught && (s.phase === 'down' ? f.d > s.hd && f.d < s.hd + 140 : f.d < s.hd && f.d > s.hd - 160));
  if (s.phase === 'up') {
    if (!ahead.length || s.hooked.length >= capacity(s)) return s.hx;
    let best = ahead[0];
    for (const f of ahead) if (f.value / (1 + Math.abs(f.x - s.hx) / 60) > best.value / (1 + Math.abs(best.x - s.hx) / 60)) best = f;
    return best.x + best.vx * 0.15;
  }
  let bx = s.hx;
  let bestGap = -1;
  for (let x = 20; x <= W - 20; x += 10) {
    let gap = 999;
    for (const f of ahead) {
      const fx = f.x + (f.vx * (f.d - s.hd)) / DROP;
      gap = Math.min(gap, Math.abs(fx - x) - f.r);
    }
    const score = gap - Math.abs(x - s.hx) * 0.15;
    if (score > bestGap) {
      bestGap = score;
      bx = x;
    }
  }
  return bx;
}

export function shopPick(s: State): UpgradeKey | null {
  const order: UpgradeKey[] = lineLength(s) < spot(s).depth ? ['line', 'hook', 'guard'] : ['hook', 'guard', 'line'];
  for (const k of order) if (s.coins >= upgradeCost(s, k) && (k !== 'line' || lineLength(s) < spot(s).depth)) return k;
  return null;
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 120);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
  }
  for (const f of s.fish) {
    if (f.caught) continue;
    f.x += f.vx * dt;
    if (f.x < 18 || f.x > W - 18) {
      f.vx = -f.vx;
      f.x = clamp(f.x, 18, W - 18);
    }
  }
  if (s.phase === 'shop') {
    s.cam += (0 - s.cam) * Math.min(1, dt * 6);
    if (s.bannerT > 0.6) return;
    if (s.autoPlay) {
      const k = shopPick(s);
      if (k) buy(s, k);
      else cast(s);
      return;
    }
    if (input.keys.has('1')) buy(s, 'line');
    else if (input.keys.has('2')) buy(s, 'hook');
    else if (input.keys.has('3')) buy(s, 'guard');
    else if (input.pressed.has('action') || input.pressed.has('down')) cast(s);
    else if (input.pointer.pressed) {
      const b = shopButtonAt(input.pointer.x, input.pointer.y);
      if (b === 'cast') cast(s);
      else if (b) buy(s, b);
    }
    return;
  }
  // Steering.
  let dir = 0;
  if (s.autoPlay) {
    const tx = autoTarget(s);
    dir = Math.abs(tx - s.hx) < 4 ? 0 : Math.sign(tx - s.hx);
  } else {
    if (input.held.has('left')) dir -= 1;
    if (input.held.has('right')) dir += 1;
    if (input.pointer.down && input.pointer.active) dir = Math.abs(input.pointer.x - s.hx) < 4 ? 0 : Math.sign(input.pointer.x - s.hx);
  }
  s.hx = clamp(s.hx + dir * SIDE_SPEED * dt, 12, W - 12);
  if (s.phase === 'down') {
    s.hd += DROP * dt;
    s.cam = Math.max(0, s.hd - 200);
    for (const f of s.fish) {
      if (!touching(s, f)) continue;
      if (s.guards > 0) {
        s.guards--;
        f.vx = -f.vx;
        f.x += Math.sign(f.x - s.hx || 1) * (f.r + HOOK_R);
        s.events.push('hit');
        continue;
      }
      hook(s, f);
      s.phase = 'up';
      break;
    }
    if (s.phase === 'down' && s.hd >= maxDepth(s)) {
      s.hd = maxDepth(s);
      s.phase = 'up';
      s.events.push('tick');
    }
    return;
  }
  // Reeling up: the reel speeds up with a full hook.
  const full = s.hooked.length >= capacity(s);
  s.hd -= (full ? 420 : 230) * dt;
  const camGoal = Math.max(0, s.hd - 380);
  s.cam += (camGoal - s.cam) * Math.min(1, dt * 8);
  if (!full) {
    for (const f of s.fish) {
      if (s.hooked.length >= capacity(s)) break;
      if (touching(s, f)) hook(s, f);
    }
  }
  if (s.hd <= 0) landCatch(s);
}

export const SHOP_BTNS: { key: UpgradeKey | 'cast'; x: number; y: number; w: number; h: number }[] = [
  { key: 'line', x: 20, y: 300, w: 100, h: 92 },
  { key: 'hook', x: 130, y: 300, w: 100, h: 92 },
  { key: 'guard', x: 240, y: 300, w: 100, h: 92 },
  { key: 'cast', x: 60, y: 420, w: 240, h: 64 },
];

export function shopButtonAt(x: number, y: number) {
  for (const b of SHOP_BTNS) if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b.key;
  return null;
}
