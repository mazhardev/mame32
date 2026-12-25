import type { Direction } from '@/game-engine/InputManager';

/**
 * Klotski (Huarong Dao): slide the big square out of the 4 × 5 box through
 * the gap at the bottom. Layouts are written row by row:
 *   B  the big 2 × 2 block      V  a tall 1 × 2 block
 *   H  a wide 2 × 1 block       S  a small 1 × 1 block      .  empty
 */
export const COLS = 4;
export const ROWS = 5;
export const GOAL = { x: 1, y: 3 };

export type Kind = 'B' | 'V' | 'H' | 'S';

export interface Piece {
  id: number;
  kind: Kind;
  x: number;
  y: number;
  w: number;
  h: number;
}

const SIZE: Record<Kind, [number, number]> = { B: [2, 2], V: [1, 2], H: [2, 1], S: [1, 1] };
export const DELTA: Record<Direction, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** Reads a layout; scanning row by row tells pieces of the same shape apart. */
export function parseLayout(rows: string[]): Piece[] {
  if (rows.length !== ROWS || rows.some((r) => r.length !== COLS)) throw new Error('Layout must be 4 × 5');
  const taken = new Set<number>();
  const pieces: Piece[] = [];
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const ch = rows[y][x];
      if (ch === '.' || taken.has(y * COLS + x)) continue;
      const kind = ch as Kind;
      const [w, h] = SIZE[kind];
      for (let dy = 0; dy < h; dy++)
        for (let dx = 0; dx < w; dx++) {
          if (rows[y + dy]?.[x + dx] !== ch || taken.has((y + dy) * COLS + x + dx)) throw new Error(`Bad ${ch} at ${x},${y}`);
          taken.add((y + dy) * COLS + x + dx);
        }
      pieces.push({ id: pieces.length, kind, x, y, w, h });
    }
  return pieces;
}

export function occupancy(pieces: Piece[]): Int8Array {
  const grid = new Int8Array(COLS * ROWS).fill(-1);
  for (const p of pieces) for (let dy = 0; dy < p.h; dy++) for (let dx = 0; dx < p.w; dx++) grid[(p.y + dy) * COLS + p.x + dx] = p.id;
  return grid;
}

export function canMove(pieces: Piece[], id: number, dir: Direction, grid = occupancy(pieces)): boolean {
  const p = pieces[id];
  const [dx, dy] = DELTA[dir];
  for (let yy = 0; yy < p.h; yy++)
    for (let xx = 0; xx < p.w; xx++) {
      const nx = p.x + xx + dx;
      const ny = p.y + yy + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) return false;
      const o = grid[ny * COLS + nx];
      if (o !== -1 && o !== id) return false;
    }
  return true;
}

export function move(pieces: Piece[], id: number, dir: Direction): Piece[] {
  const [dx, dy] = DELTA[dir];
  return pieces.map((p) => (p.id === id ? { ...p, x: p.x + dx, y: p.y + dy } : p));
}

export const solved = (pieces: Piece[]) => pieces.some((p) => p.kind === 'B' && p.x === GOAL.x && p.y === GOAL.y);

/** A key that ignores which of two same-shaped blocks is which. */
export function stateKey(pieces: Piece[]): string {
  const cells = new Array<string>(COLS * ROWS).fill('.');
  for (const p of pieces) for (let dy = 0; dy < p.h; dy++) for (let dx = 0; dx < p.w; dx++) cells[(p.y + dy) * COLS + p.x + dx] = p.kind;
  return cells.join('');
}

const DIRS: Direction[] = ['up', 'down', 'left', 'right'];

const rowsOf = (key: string) => Array.from({ length: ROWS }, (_, y) => key.slice(y * COLS, y * COLS + COLS));

/** Every position one slide away, as solver keys. */
function neighbours(ps: Piece[]): { id: number; dir: Direction; key: string; next: Piece[] }[] {
  const grid = occupancy(ps);
  const out: { id: number; dir: Direction; key: string; next: Piece[] }[] = [];
  for (const p of ps)
    for (const dir of DIRS) {
      if (!canMove(ps, p.id, dir, grid)) continue;
      const next = move(ps, p.id, dir);
      out.push({ id: p.id, dir, key: stateKey(next), next });
    }
  return out;
}

/**
 * Fewest one-square slides to free the big block, or null if it cannot be
 * done. Searches positions by key only (same-shaped blocks are swappable),
 * then replays the route on the real pieces to get each block's id.
 */
export function solve(start: Piece[]): { steps: number; path: { id: number; dir: Direction }[] } | null {
  const startKey = stateKey(start);
  const prev = new Map<string, string>([[startKey, '']]);
  const queue = [startKey];
  let goal: string | null = null;
  for (let qi = 0; qi < queue.length; qi++) {
    const k = queue[qi];
    const ps = parseLayout(rowsOf(k));
    if (solved(ps)) {
      goal = k;
      break;
    }
    for (const n of neighbours(ps)) {
      if (prev.has(n.key)) continue;
      prev.set(n.key, k);
      queue.push(n.key);
    }
  }
  if (goal === null) return null;
  const keys: string[] = [];
  for (let c = goal; c; c = prev.get(c) ?? '') keys.unshift(c);
  const path: { id: number; dir: Direction }[] = [];
  let ps = start;
  for (let i = 1; i < keys.length; i++) {
    const n = neighbours(ps).find((m) => m.key === keys[i])!;
    path.push({ id: n.id, dir: n.dir });
    ps = n.next;
  }
  return { steps: path.length, path };
}

export function starsFor(steps: number, par: number): number {
  return steps <= par ? 3 : steps <= Math.ceil(par * 1.4) ? 2 : 1;
}
