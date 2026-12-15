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
export const T = 12;
export const COLS = 30;
export const ROWS = 46;
export const TOP = 48;
export const LEVEL_COUNT = 7;
export const REACH = 5 * T;

export const AIR = 0;
export const DIRT = 1;
export const STONE = 2;
export const ORE = 3;
export const ROCK = 4;
export type Block = typeof DIRT | typeof STONE;

const GRAVITY = 900;
const PW = 10;
const PH = 22;
const CW = 12;
const CH = 12;

export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  ground: boolean;
}

export interface Gloom extends Body {
  burrow: boolean;
  leap: number;
  dig: number;
  fade: number;
}

export interface State extends LevelState {
  random: () => number;
  grid: Uint8Array;
  surface: number[];
  stoneTop: number;
  player: Body;
  face: number;
  hearts: number;
  hurtT: number;
  dirt: number;
  stone: number;
  ore: number;
  placed: number;
  block: Block;
  phase: 'day' | 'night';
  clock: number;
  dayLen: number;
  nightLen: number;
  spawnT: number;
  glooms: Gloom[];
  dug: number;
  noHit: number;
  hitThisNight: boolean;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export function tune(d: DifficultySetting) {
  if (d === 'easy') return { day: 50, night: 28, hearts: 4, spawn: 3.4, speed: 38 };
  if (d === 'hard') return { day: 34, night: 34, hearts: 3, spawn: 2.4, speed: 52 };
  return { day: 42, night: 30, hearts: 3, spawn: 2.9, speed: 45 };
}

export const idx = (c: number, r: number) => r * COLS + c;
export function at(s: State, c: number, r: number) {
  if (c < 0 || c >= COLS) return ROCK;
  if (r < 0) return AIR;
  if (r >= ROWS) return ROCK;
  return s.grid[idx(c, r)];
}
const solidAt = (s: State, c: number, r: number) => at(s, c, r) !== AIR;

export function makeWorld(seed: string) {
  const r = createRng(seed).next;
  const grid = new Uint8Array(COLS * ROWS);
  const surface: number[] = [];
  let h = 14;
  const stoneTop = 22;
  for (let c = 0; c < COLS; c++) {
    if (c > 0 && r() < 0.3) h = clamp(h + (r() < 0.5 ? -1 : 1), 12, 16);
    surface.push(h);
    for (let row = h; row < ROWS; row++) {
      let v: number = row < stoneTop + (r() < 0.3 ? 1 : 0) ? DIRT : STONE;
      if (v === STONE && r() < 0.07) v = ORE;
      if (row === ROWS - 1) v = ROCK;
      grid[idx(c, row)] = v;
    }
  }
  return { grid, surface, stoneTop };
}

function startNight(s: State) {
  s.phase = 'night';
  s.clock = s.nightLen;
  s.spawnT = 1.5;
  s.hitThisNight = false;
  s.banner = `Night ${s.levelIndex + 1}`;
  s.bannerT = 1;
  s.events.push('whoosh');
}

export function loadLevel(s: State) {
  s.phase = 'day';
  s.clock = s.dayLen;
  s.glooms = [];
  s.banner = `Day ${s.levelIndex + 1}`;
  s.bannerT = 1;
}

export function create(difficulty: DifficultySetting, random: () => number, start = 0): State {
  const t = tune(difficulty);
  const level = clamp(start, 0, LEVEL_COUNT - 1);
  const world = makeWorld(`dig-and-build-${Math.floor(random() * 1e6)}`);
  const c = Math.floor(COLS / 2);
  const s = {
    ...baseState(),
    difficulty,
    random,
    levelIndex: level,
    reached: Math.max(0, start),
    cleared: 0,
    won: false,
    cause: '',
    ...world,
    player: { x: c * T + T / 2 - PW / 2, y: TOP + world.surface[c] * T - PH, vx: 0, vy: 0, w: PW, h: PH, ground: true },
    face: 1,
    hearts: t.hearts,
    hurtT: 0,
    dirt: level * 4,
    stone: level * 3,
    ore: 0,
    placed: 0,
    block: STONE,
    dayLen: t.day,
    nightLen: t.night,
    spawnT: 0,
    glooms: [],
    dug: 0,
    noHit: 0,
    hitThisNight: false,
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

/** Moves a body through the tiles, one axis at a time. */
export function move(s: State, b: Body, dx: number, dy: number) {
  b.x += dx;
  if (hits(s, b)) {
    b.x -= dx;
    const step = Math.sign(dx);
    while (step && !hits(s, { ...b, x: b.x + step })) b.x += step;
    b.vx = 0;
  }
  b.ground = false;
  b.y += dy;
  if (hits(s, b)) {
    b.y -= dy;
    const step = Math.sign(dy);
    while (step && !hits(s, { ...b, y: b.y + step })) b.y += step;
    if (dy > 0) b.ground = true;
    b.vy = 0;
  }
}

function hits(s: State, b: { x: number; y: number; w: number; h: number }) {
  const c0 = Math.floor(b.x / T);
  const c1 = Math.floor((b.x + b.w - 0.01) / T);
  const r0 = Math.floor((b.y - TOP) / T);
  const r1 = Math.floor((b.y + b.h - 0.01 - TOP) / T);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (solidAt(s, c, r)) return true;
  return false;
}

const overlaps = (b: Body, c: number, r: number) => b.x < (c + 1) * T && b.x + b.w > c * T && b.y < TOP + (r + 1) * T && b.y + b.h > TOP + r * T;

export function cellAt(x: number, y: number) {
  return { c: Math.floor(x / T), r: Math.floor((y - TOP) / T) };
}

export function inReach(s: State, c: number, r: number) {
  const p = s.player;
  return Math.hypot(c * T + T / 2 - (p.x + p.w / 2), TOP + r * T + T / 2 - (p.y + p.h / 2)) <= REACH;
}

export function dig(s: State, c: number, r: number): boolean {
  const v = at(s, c, r);
  if (v === AIR || v === ROCK || !inReach(s, c, r)) return false;
  s.grid[idx(c, r)] = AIR;
  s.dug++;
  if (v === DIRT) s.dirt++;
  else if (v === STONE) s.stone++;
  else {
    s.ore++;
    s.stone++;
    s.score += 25;
    s.events.push('coin');
  }
  burst(s.sparks, c * T + T / 2, TOP + r * T + T / 2, v === DIRT ? '#a16207' : v === ORE ? '#fbbf24' : '#94a3b8', 6, 70, s.random);
  s.events.push('pop');
  return true;
}

export function place(s: State, c: number, r: number, block: Block = s.block): boolean {
  if (at(s, c, r) !== AIR || r < 0 || !inReach(s, c, r)) return false;
  if ((block === DIRT ? s.dirt : s.stone) <= 0) return false;
  if (overlaps(s.player, c, r) || s.glooms.some((g) => overlaps(g, c, r))) return false;
  s.grid[idx(c, r)] = block;
  if (block === DIRT) s.dirt--;
  else s.stone--;
  s.placed++;
  s.events.push('blip');
  return true;
}

/** A tap on a tile digs it, or builds there if it is empty. */
export function tapTile(s: State, x: number, y: number) {
  const { c, r } = cellAt(x, y);
  if (r < 0 || r >= ROWS) return;
  if (at(s, c, r) === AIR) {
    if (!place(s, c, r)) {
      const other: Block = s.block === STONE ? DIRT : STONE;
      place(s, c, r, other);
    }
  } else dig(s, c, r);
}

function spawnGloom(s: State) {
  const side = s.random() < 0.5 ? 0 : COLS - 1;
  const night = s.levelIndex;
  const g: Gloom = {
    x: side * T,
    y: TOP + s.surface[side] * T - CH - 30,
    vx: 0,
    vy: 0,
    w: CW,
    h: CH,
    ground: false,
    burrow: night >= 2 && s.random() < 0.25 + night * 0.06,
    leap: night >= 4 ? 2 : 1,
    dig: 0,
    fade: 0,
  };
  // Spawn above whatever is there so nothing starts inside a block.
  while (hits(s, g) && g.y > 0) g.y -= T;
  s.glooms.push(g);
}

function stepGloom(s: State, g: Gloom, dt: number, speed: number) {
  const p = s.player;
  const dirX = Math.sign(p.x + p.w / 2 - (g.x + g.w / 2));
  g.vx = dirX * speed;
  g.vy = Math.min(600, g.vy + GRAVITY * dt);
  const before = g.x;
  const want = g.vx * dt;
  move(s, g, want, g.vy * dt);
  const blocked = dirX !== 0 && Math.abs(g.x - before) < Math.abs(want) * 0.5;
  const c = Math.floor((g.x + g.w / 2) / T);
  const r = Math.floor((g.y + g.h - 1 - TOP) / T);
  if (blocked && g.ground) {
    const front = c + dirX;
    let height = 0;
    while (height < 3 && solidAt(s, front, r - height)) height++;
    if (height <= g.leap && !solidAt(s, c, r - height) && !solidAt(s, c, r - height - 1)) g.vy = -Math.sqrt(2 * GRAVITY * (height * T + 12));
    else if (g.burrow) {
      g.dig += dt;
      if (g.dig > 1) {
        g.dig = 0;
        if (at(s, front, r) === DIRT) s.grid[idx(front, r)] = AIR;
      }
    }
  }
  // Burrowers also dig down through dirt toward a player below them.
  if (g.burrow && g.ground && p.y > g.y + T && Math.abs(p.x - g.x) < T * 2) {
    g.dig += dt;
    if (g.dig > 1.2) {
      g.dig = 0;
      if (at(s, c, r + 1) === DIRT) s.grid[idx(c, r + 1)] = AIR;
    }
  }
}

function touches(a: Body, b: Body) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 300);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  const t = tune(s.difficulty);
  const p = s.player;
  // Player.
  const dir = (input.held.has('right') ? 1 : 0) - (input.held.has('left') ? 1 : 0);
  if (dir) s.face = dir;
  p.vx = dir * 90;
  if ((input.pressed.has('action') || input.pressed.has('up')) && p.ground) {
    p.vy = -300;
    s.events.push('jump');
  }
  if (input.pressed.has('action2')) s.block = s.block === STONE ? DIRT : STONE;
  p.vy = Math.min(600, p.vy + GRAVITY * dt);
  move(s, p, p.vx * dt, p.vy * dt);
  if (input.pointer.pressed) tapTile(s, input.pointer.x, input.pointer.y);
  if (s.hurtT > 0) s.hurtT -= dt;
  // Clock.
  s.clock -= dt;
  if (s.phase === 'day') {
    if (s.clock <= 0) startNight(s);
    return;
  }
  s.spawnT -= dt;
  if (s.spawnT <= 0 && s.clock > 3) {
    spawnGloom(s);
    s.spawnT = Math.max(0.9, t.spawn - s.levelIndex * 0.25);
  }
  const speed = t.speed + s.levelIndex * 4;
  for (const g of s.glooms) {
    stepGloom(s, g, dt, speed);
    if (s.hurtT <= 0 && touches(g, p)) {
      s.hearts--;
      s.hitThisNight = true;
      s.hurtT = 1.2;
      p.vy = -200;
      g.x -= Math.sign(p.x - g.x) * T;
      s.events.push('hit');
      burst(s.sparks, p.x + p.w / 2, p.y + p.h / 2, '#a855f7', 12, 120, s.random);
      if (s.hearts <= 0) {
        loseRun(s, 'The glooms caught you in the dark');
        return;
      }
    }
  }
  if (s.clock <= 0) {
    // Dawn: the glooms melt away.
    for (const g of s.glooms) burst(s.sparks, g.x + g.w / 2, g.y + g.h / 2, '#c084fc', 6, 80, s.random);
    s.glooms = [];
    s.score += 150;
    if (!s.hitThisNight) s.noHit++;
    s.hearts = Math.min(tune(s.difficulty).hearts, s.hearts + 1);
    nextLevel(s, LEVEL_COUNT, loadLevel);
  }
}
