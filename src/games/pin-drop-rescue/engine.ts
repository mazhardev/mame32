import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';
import { LEVELS } from './levels';

export const W = 360;
export const H = 600;
export const CELL = 10;
export const BLOCK = 3;
export const COLS = 36;
export const ROWS = 54;
export const TOP = 60;
export const LEVEL_COUNT = LEVELS.length;
export const STEP_RATE = 40;

export const EMPTY = 0;
export const WALL = 1;
export const GOLD = 2;
export const WATER = 3;
export const LAVA = 4;
export const STONE = 5;
export const PIN = 6;

export interface Board {
  grid: Uint8Array;
  pinOf: Int8Array;
  zone: Uint8Array;
  /** Cells the hero stands in; lava here ends the run. */
  hero: Uint8Array;
  goldStart: number;
  pins: number;
  tick: number;
}

export interface State extends LevelState {
  random: () => number;
  board: Board;
  pulled: boolean[];
  pullAnim: { id: number; t: number }[];
  need: number;
  stepAcc: number;
  winT: number;
  heroMood: 'wait' | 'happy' | 'hurt';
  pullsUsed: number;
  goldSaved: number;
  cooled: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
}

export const idx = (c: number, r: number) => r * COLS + c;
export const HERO_C = 15;

export function parse(map: string[]): Board {
  const grid = new Uint8Array(COLS * ROWS);
  const pinOf = new Int8Array(COLS * ROWS).fill(-1);
  const zone = new Uint8Array(COLS * ROWS);
  let pins = 0;
  map.forEach((line, br) => {
    for (let bc = 0; bc < 12; bc++) {
      const ch = line[bc] ?? ' ';
      for (let y = 0; y < BLOCK; y++) {
        for (let x = 0; x < BLOCK; x++) {
          const i = idx(bc * BLOCK + x, br * BLOCK + y);
          if (ch === '#') grid[i] = WALL;
          else if (ch === 'g') grid[i] = GOLD;
          else if (ch === 'w') grid[i] = WATER;
          else if (ch === 'l') grid[i] = LAVA;
          else if (ch === 's') grid[i] = STONE;
          else if (ch === 'H') zone[i] = 1;
          else if (ch >= 'a' && ch <= 'f') {
            // Pins are one cell thick, in the middle of their block row.
            if (y === 1) {
              grid[i] = PIN;
              pinOf[i] = ch.charCodeAt(0) - 97;
              pins = Math.max(pins, pinOf[i] + 1);
            }
          }
        }
      }
    }
  });
  const goldStart = grid.reduce((t, v) => t + (v === GOLD ? 1 : 0), 0);
  // The hero stands in the middle of the bottom row of the room.
  const hero = new Uint8Array(COLS * ROWS);
  let bottom = -1;
  for (let i = 0; i < zone.length; i++) if (zone[i]) bottom = Math.max(bottom, Math.floor(i / COLS));
  for (let r = bottom - 3; r <= bottom; r++) for (let c = HERO_C; c < HERO_C + 6; c++) if (r >= 0 && zone[idx(c, r)]) hero[idx(c, r)] = 1;
  return { grid, pinOf, zone, hero, goldStart, pins, tick: 0 };
}

export function pullPin(b: Board, id: number) {
  for (let i = 0; i < b.grid.length; i++) {
    if (b.pinOf[i] === id) {
      b.grid[i] = EMPTY;
      b.pinOf[i] = -1;
    }
  }
}

/** One physics step. Returns true if anything moved or reacted. */
export function step(b: Board): boolean {
  const g = b.grid;
  b.tick++;
  let moved = false;
  const flip = b.tick % 2 === 0;
  const moving = new Uint8Array(g.length);
  for (let r = ROWS - 1; r >= 0; r--) {
    for (let k = 0; k < COLS; k++) {
      const c = flip ? COLS - 1 - k : k;
      const i = idx(c, r);
      const v = g[i];
      if (v < GOLD || v > STONE || moving[i]) continue;
      if (v === LAVA && b.tick % 3 !== 0) continue;
      const below = r + 1 < ROWS ? idx(c, r + 1) : -1;
      const tryMove = (j: number, swapLiquid: boolean) => {
        if (j < 0) return false;
        const t = g[j];
        if (t === EMPTY || (swapLiquid && t === WATER)) {
          g[j] = v;
          g[i] = t;
          moving[j] = 1;
          moved = true;
          return true;
        }
        return false;
      };
      const granular = v === GOLD || v === STONE;
      if (tryMove(below, granular)) continue;
      const d = flip ? 1 : -1;
      let done = false;
      for (const dc of [d, -d]) {
        const nc = c + dc;
        if (nc < 0 || nc >= COLS || r + 1 >= ROWS) continue;
        if (g[idx(nc, r)] !== EMPTY && !(granular && g[idx(nc, r)] === WATER)) continue;
        if (tryMove(idx(nc, r + 1), granular)) {
          done = true;
          break;
        }
      }
      if (done || granular) continue;
      // Liquids spread sideways.
      const side = (b.tick + c + r) % 2 === 0 ? 1 : -1;
      for (const dc of [side, -side]) {
        const nc = c + dc;
        if (nc >= 0 && nc < COLS && tryMove(idx(nc, r), false)) break;
      }
    }
  }
  // Reactions: water cools lava into stone; lava melts gold.
  for (let i = 0; i < g.length; i++) {
    if (g[i] !== LAVA) continue;
    const c = i % COLS;
    const near = [c > 0 ? i - 1 : -1, c < COLS - 1 ? i + 1 : -1, i - COLS, i + COLS];
    for (const n of near) {
      if (n < 0 || n >= g.length) continue;
      if (g[n] === WATER) {
        // Lava hardens; the water boils on top of it and keeps cooling.
        g[i] = STONE;
        moved = true;
        break;
      }
      if (g[n] === GOLD) {
        g[n] = EMPTY;
        moved = true;
      }
    }
  }
  return moved;
}

export function count(b: Board, kind: number, inZone = false) {
  let n = 0;
  for (let i = 0; i < b.grid.length; i++) if (b.grid[i] === kind && (!inZone || b.zone[i])) n++;
  return n;
}

export function lavaOnHero(b: Board) {
  for (let i = 0; i < b.grid.length; i++) if (b.hero[i] && b.grid[i] === LAVA) return true;
  return false;
}

export const needFor = (b: Board, d: DifficultySetting) => Math.ceil(b.goldStart * (d === 'easy' ? 0.4 : d === 'hard' ? 0.6 : 0.5));

/** How a run of the board ends after the given pulls: 'win', 'lose' or 'open'. */
export function verdict(b: Board, need: number): 'win' | 'lose' | 'open' {
  if (lavaOnHero(b)) return 'lose';
  if (count(b, GOLD) < need) return 'lose';
  if (count(b, GOLD, true) >= need) return 'win';
  return 'open';
}

/** Lets the board settle (or up to a limit) and reports the outcome. */
export function settle(b: Board, need: number, maxSteps = 200): 'win' | 'lose' | 'open' {
  let quiet = 0;
  for (let k = 0; k < maxSteps; k++) {
    const moved = step(b);
    const v = verdict(b, need);
    if (v === 'lose') return v;
    quiet = moved ? 0 : quiet + 1;
    if (quiet > 40) break;
  }
  return verdict(b, need);
}

export function loadLevel(s: State) {
  s.board = parse(LEVELS[s.levelIndex].map);
  s.pulled = Array.from({ length: s.board.pins }, () => false);
  s.pullAnim = [];
  s.need = needFor(s.board, s.difficulty);
  s.winT = 0;
  s.heroMood = 'wait';
  s.banner = LEVELS[s.levelIndex].name;
  s.bannerT = 1.1;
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
    stepAcc: 0,
    pullsUsed: 0,
    goldSaved: 0,
    cooled: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
  } as unknown as State;
  loadLevel(s);
  return s;
}

export function pull(s: State, id: number): boolean {
  if (s.over || s.bannerT > 0 || id < 0 || id >= s.pulled.length || s.pulled[id] || s.winT > 0) return false;
  s.pulled[id] = true;
  s.pullAnim.push({ id, t: 0 });
  pullPin(s.board, id);
  s.pullsUsed++;
  s.events.push('whoosh');
  return true;
}

/** Each pin's handle, for drawing and tapping. */
export function pinBoxes(map: string[]) {
  const boxes: { id: number; x: number; y: number; w: number; h: number; handleLeft: boolean }[] = [];
  map.forEach((line, br) => {
    for (let bc = 0; bc < 12; bc++) {
      const ch = line[bc];
      if (!ch || ch < 'a' || ch > 'f') continue;
      const id = ch.charCodeAt(0) - 97;
      const box = boxes.find((b) => b.id === id);
      const x = bc * BLOCK * CELL;
      const y = TOP + br * BLOCK * CELL;
      if (box) {
        const right = Math.max(box.x + box.w, x + BLOCK * CELL);
        box.x = Math.min(box.x, x);
        box.w = right - box.x;
      } else boxes.push({ id, x, y, w: BLOCK * CELL, h: BLOCK * CELL, handleLeft: false });
    }
  });
  for (const b of boxes) b.handleLeft = b.x + b.w / 2 < W / 2;
  return boxes;
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 300);
  for (const a of s.pullAnim) a.t += dt;
  s.pullAnim = s.pullAnim.filter((a) => a.t < 0.5);
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  if (input.pointer.pressed) {
    const { x, y } = input.pointer;
    const hit = pinBoxes(LEVELS[s.levelIndex].map).find((b) => x >= b.x - 6 && x <= b.x + b.w + 6 && y >= b.y - 4 && y <= b.y + b.h + 4 && !s.pulled[b.id]);
    if (hit) pull(s, hit.id);
    else s.events.push('blip');
  }
  s.stepAcc += dt * STEP_RATE;
  const stoneBefore = count(s.board, STONE);
  while (s.stepAcc >= 1) {
    s.stepAcc -= 1;
    step(s.board);
  }
  const stoneNow = count(s.board, STONE);
  if (stoneNow > stoneBefore) {
    s.cooled += stoneNow - stoneBefore;
    if (s.random() < 0.3) s.events.push('tick');
  }
  const v = verdict(s.board, s.need);
  if (v === 'lose') {
    s.heroMood = 'hurt';
    loseRun(s, lavaOnHero(s.board) ? 'The lava reached the hero' : 'Too much gold melted');
    return;
  }
  if (v === 'win') {
    s.heroMood = 'happy';
    s.winT += dt;
    if (s.winT > 1.2) {
      const saved = count(s.board, GOLD, true);
      s.goldSaved += saved;
      s.score += 100 + saved * 2 + Math.max(0, s.board.pins - s.pulled.filter(Boolean).length) * 30;
      s.events.push('coin');
      burst(s.sparks, W / 2, H - 60, '#facc15', 24, 200, s.random);
      nextLevel(s, LEVEL_COUNT, loadLevel);
    }
  }
}
