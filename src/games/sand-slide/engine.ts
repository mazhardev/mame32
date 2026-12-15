import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';
import { loseRun, nextLevel } from '../_shared/arcade/campaign';
import type { LevelState } from '../_shared/arcade/campaign';

export const W = 360;
export const H = 600;
export const CELL = 8;
export const COLS = 45;
export const ROWS = 66;
export const TOP = H - ROWS * CELL; // 72
export const BLOCK = 4; // cells per block side
export const LEVEL_COUNT = 12;
export const COLORS = ['#ef4444', '#3b82f6', '#facc15', '#22c55e', '#a855f7'];
export const SHADES = ['#b91c1c', '#1d4ed8', '#ca8a04', '#15803d', '#7e22ce'];
/** Sand above this row when a piece lands ends the run. */
export const DANGER_ROW = 6;

/** Tetromino shapes as block offsets. */
export const SHAPES: [number, number][][] = [
  [[0, 0], [1, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [3, 0]],
  [[0, 0], [0, 1], [1, 1], [2, 1]],
  [[2, 0], [0, 1], [1, 1], [2, 1]],
  [[1, 0], [0, 1], [1, 1], [2, 1]],
  [[1, 0], [2, 0], [0, 1], [1, 1]],
  [[0, 0], [1, 0], [1, 1], [2, 1]],
];

export interface Piece {
  shape: [number, number][];
  color: number;
  /** Left edge in cells. */
  x: number;
  /** Top edge in cells (may be fractional while falling). */
  y: number;
  id: number;
}

export interface State extends LevelState {
  random: () => number;
  /** 0 = empty, otherwise colour index + 1. */
  grid: Uint8Array;
  piece: Piece;
  next: Piece;
  pieceCount: number;
  colors: number;
  fallSpeed: number;
  goal: number;
  lines: number;
  totalLines: number;
  bestChain: number;
  sandAcc: number;
  checkT: number;
  flash: { cells: number[]; t: number; color: number } | null;
  sparks: Spark[];
  banner: string;
  bannerT: number;
  dropping: boolean;
  /** True once the current piece has been swapped. */
  swapped: boolean;
  swaps: number;
  /** True while grains are still sliding. */
  settling: boolean;
}

export const idx = (c: number, r: number) => r * COLS + c;

export function levelInfo(index: number, d: DifficultySetting) {
  const colors = index < 4 ? 2 : index < 10 ? 3 : 4;
  const base = d === 'easy' ? 3 : d === 'hard' ? 7 : 5;
  return { colors, goal: 2 + Math.floor(index / 4), fallSpeed: base + index * 0.5 };
}

export function rotate(shape: [number, number][]): [number, number][] {
  const r = shape.map(([x, y]) => [-y, x] as [number, number]);
  const mx = Math.min(...r.map((p) => p[0]));
  const my = Math.min(...r.map((p) => p[1]));
  return r.map(([x, y]) => [x - mx, y - my] as [number, number]);
}

export const pieceWidth = (p: { shape: [number, number][] }) => (Math.max(...p.shape.map((b) => b[0])) + 1) * BLOCK;

function newPiece(s: State): Piece {
  const shape = SHAPES[Math.floor(s.random() * SHAPES.length)];
  const piece: Piece = { shape, color: Math.floor(s.random() * s.colors), x: 0, y: 0, id: ++s.pieceCount };
  piece.x = Math.floor((COLS - pieceWidth(piece)) / 2);
  return piece;
}

/** True when the piece at (x, y) overlaps sand or leaves the board. */
export function blocked(grid: Uint8Array, shape: [number, number][], x: number, y: number): boolean {
  const top = Math.floor(y);
  for (const [bx, by] of shape) {
    for (let cy = 0; cy < BLOCK; cy++) {
      for (let cx = 0; cx < BLOCK; cx++) {
        const c = x + bx * BLOCK + cx;
        const r = top + by * BLOCK + cy;
        if (c < 0 || c >= COLS || r >= ROWS) return true;
        if (r >= 0 && grid[idx(c, r)]) return true;
      }
    }
  }
  return false;
}

/** Turns the piece into sand where it lies. */
function settle(s: State) {
  const p = s.piece;
  const top = Math.floor(p.y);
  let high = ROWS;
  for (const [bx, by] of p.shape) {
    for (let cy = 0; cy < BLOCK; cy++) {
      for (let cx = 0; cx < BLOCK; cx++) {
        const r = top + by * BLOCK + cy;
        if (r < 0) continue;
        s.grid[idx(p.x + bx * BLOCK + cx, r)] = p.color + 1;
        high = Math.min(high, r);
      }
    }
  }
  s.events.push('whoosh');
  s.score += 4;
  s.dropping = false;
  s.swapped = false;
  s.piece = s.next;
  s.next = newPiece(s);
  if (high < DANGER_ROW || blocked(s.grid, s.piece.shape, s.piece.x, s.piece.y)) loseRun(s, 'The sand reached the top');
}

/** One step of falling sand. */
export function sandStep(grid: Uint8Array, flip: boolean): boolean {
  let moved = false;
  for (let r = ROWS - 2; r >= 0; r--) {
    for (let k = 0; k < COLS; k++) {
      const c = flip ? COLS - 1 - k : k;
      const v = grid[idx(c, r)];
      if (!v) continue;
      if (!grid[idx(c, r + 1)]) {
        grid[idx(c, r + 1)] = v;
        grid[idx(c, r)] = 0;
        moved = true;
        continue;
      }
      const d1 = flip ? 1 : -1;
      for (const d of [d1, -d1]) {
        const nc = c + d;
        if (nc >= 0 && nc < COLS && !grid[idx(nc, r + 1)] && !grid[idx(nc, r)]) {
          grid[idx(nc, r + 1)] = v;
          grid[idx(c, r)] = 0;
          moved = true;
          break;
        }
      }
    }
  }
  return moved;
}

/** Cells of one colour that join the left wall to the right wall, or null. */
export function findBridge(grid: Uint8Array): { cells: number[]; color: number } | null {
  const seen = new Uint8Array(COLS * ROWS);
  for (let r = 0; r < ROWS; r++) {
    const start = idx(0, r);
    const v = grid[start];
    if (!v || seen[start]) continue;
    const stack = [start];
    const cells: number[] = [];
    seen[start] = 1;
    let reaches = false;
    while (stack.length) {
      const i = stack.pop()!;
      cells.push(i);
      const c = i % COLS;
      const rr = (i - c) / COLS;
      if (c === COLS - 1) reaches = true;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nc = c + dc;
          const nr = rr + dr;
          if ((!dc && !dr) || nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
          const n = idx(nc, nr);
          if (seen[n] || grid[n] !== v) continue;
          seen[n] = 1;
          stack.push(n);
        }
      }
    }
    if (reaches) return { cells, color: v - 1 };
  }
  return null;
}

export function loadLevel(s: State) {
  const info = levelInfo(s.levelIndex, s.difficulty);
  s.colors = info.colors;
  s.goal = info.goal;
  s.fallSpeed = info.fallSpeed;
  s.lines = 0;
  s.grid = new Uint8Array(COLS * ROWS);
  s.flash = null;
  s.piece = newPiece(s);
  s.next = newPiece(s);
  s.dropping = false;
  s.swapped = false;
  s.banner = `Level ${s.levelIndex + 1}`;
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
    pieceCount: 0,
    swapped: false,
    swaps: 0,
    settling: false,
    totalLines: 0,
    bestChain: 0,
    sandAcc: 0,
    checkT: 0,
    sparks: [],
  } as unknown as State;
  loadLevel(s);
  return s;
}

/** Moves the piece sideways by a number of cells if it fits. */
export function shift(s: State, dx: number) {
  const p = s.piece;
  const step = Math.sign(dx);
  for (let k = 0; k < Math.abs(dx); k++) {
    if (blocked(s.grid, p.shape, p.x + step, p.y)) break;
    p.x += step;
  }
}

export function turn(s: State) {
  const p = s.piece;
  const shape = rotate(p.shape);
  const width = (Math.max(...shape.map((b) => b[0])) + 1) * BLOCK;
  const x = clamp(p.x, 0, COLS - width);
  if (!blocked(s.grid, shape, x, p.y)) {
    p.shape = shape;
    p.x = x;
    s.events.push('click');
  }
}

/** Swaps the falling piece with the next one, once per piece. */
export function swap(s: State): boolean {
  if (s.swapped) return false;
  const cur = s.piece;
  const nxt = s.next;
  const x = clamp(cur.x, 0, COLS - pieceWidth(nxt));
  if (blocked(s.grid, nxt.shape, x, cur.y)) return false;
  nxt.x = x;
  nxt.y = cur.y;
  cur.x = Math.floor((COLS - pieceWidth(cur)) / 2);
  cur.y = 0;
  s.piece = nxt;
  s.next = cur;
  s.swapped = true;
  s.swaps++;
  s.events.push('select');
  return true;
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 300);
  if (s.flash) {
    s.flash.t -= dt;
    if (s.flash.t <= 0) {
      for (const i of s.flash.cells) s.grid[i] = 0;
      s.flash = null;
    }
  }
  if (s.over) return;
  if (s.bannerT > 0) {
    s.bannerT -= dt;
    if (s.bannerT <= 0) s.banner = '';
    return;
  }
  // Sand falls at a fixed rate.
  s.sandAcc += dt * 45;
  while (s.sandAcc >= 1) {
    s.sandAcc -= 1;
    s.settling = sandStep(s.grid, Math.floor(s.time * 45) % 2 === 0);
  }
  s.checkT -= dt;
  if (!s.flash && s.checkT <= 0) {
    s.checkT = 0.12;
    const bridge = findBridge(s.grid);
    if (bridge) {
      s.flash = { cells: bridge.cells, t: 0.35, color: bridge.color };
      s.lines++;
      s.totalLines++;
      s.score += 100 + bridge.cells.length;
      s.events.push('success');
      burst(s.sparks, W / 2, TOP + Math.floor(bridge.cells[0] / COLS) * CELL, COLORS[bridge.color], 24, 220, s.random);
      if (s.lines >= s.goal) {
        s.score += 150;
        nextLevel(s, LEVEL_COUNT, loadLevel);
        return;
      }
    }
  }
  // Controls.
  const p = s.piece;
  if (!s.dropping) {
    if (input.pressed.has('left')) shift(s, -BLOCK);
    if (input.pressed.has('right')) shift(s, BLOCK);
    if (input.pressed.has('up')) turn(s);
    if (input.pressed.has('action2') && !swap(s)) s.events.push('blip');
    if (input.pressed.has('action')) s.dropping = true;
    if (input.pointer.active && input.pointer.down) {
      const target = Math.round((input.pointer.x / CELL) - pieceWidth(p) / 2);
      shift(s, clamp(target, 0, COLS - pieceWidth(p)) - p.x);
    }
    if (input.pointer.released) s.dropping = true;
  }
  const speed = s.dropping ? 70 : input.held.has('down') ? s.fallSpeed * 4 : s.fallSpeed;
  let fall = speed * dt;
  while (fall > 0) {
    const step = Math.min(1, fall);
    if (blocked(s.grid, p.shape, p.x, p.y + step)) {
      p.y = Math.floor(p.y);
      while (!blocked(s.grid, p.shape, p.x, p.y + 1)) p.y += 1;
      settle(s);
      return;
    }
    p.y += step;
    fall -= step;
  }
}

/** Where the piece would land if dropped at column x. */
export function landing(grid: Uint8Array, shape: [number, number][], x: number, y = 0): number {
  let yy = Math.floor(y);
  if (blocked(grid, shape, x, yy)) return -1;
  while (!blocked(grid, shape, x, yy + 1)) yy++;
  return yy;
}
