import type { Direction } from '@/game-engine/InputManager';

/**
 * Roll the Block: a 1×1×2 block rolls over a floating floor of tiles. It can
 * stand upright on one tile or lie flat across two. The goal is to drop it
 * upright into the square hole.
 *
 * Map characters:
 *   ' ' or '-'  empty space          'o'  floor
 *   'S'         start (floor)        'G'  goal hole
 *   'f'         fragile tile: the block may not stand upright on it
 *   'a'..'d'    soft switch: toggles bridge group A..D when anything touches it
 *   'A'..'D'    heavy switch: toggles bridge group A..D only when standing on it
 *   '1'..'4'    bridge tile of group A..D, off at the start
 *   '5'..'8'    bridge tile of group A..D, on at the start
 */
export type Orientation = 'up' | 'h' | 'v';

export interface Block {
  x: number;
  y: number;
  o: Orientation;
}

export interface Level {
  w: number;
  h: number;
  tiles: string[];
  start: Block;
}

export interface Pos {
  block: Block;
  /** Bit k set when bridge group k is on. */
  bridges: number;
}

export function parseLevel(rows: string[]): { level: Level; pos: Pos } {
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const tiles = rows.map((r) => r.padEnd(w, ' ').replace(/-/g, ' '));
  let start: Block = { x: 0, y: 0, o: 'up' };
  let bridges = 0;
  tiles.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === 'S') start = { x, y, o: 'up' };
      if (ch >= '5' && ch <= '8') bridges |= 1 << (ch.charCodeAt(0) - 53);
    }),
  );
  return { level: { w, h, tiles, start }, pos: { block: start, bridges } };
}

export function tileAt(level: Level, x: number, y: number): string {
  if (x < 0 || y < 0 || x >= level.w || y >= level.h) return ' ';
  return level.tiles[y][x];
}

/** Bridge group of a tile (0–3), or -1 if it is not a bridge. */
export function bridgeGroup(ch: string): number {
  if (ch >= '1' && ch <= '4') return ch.charCodeAt(0) - 49;
  if (ch >= '5' && ch <= '8') return ch.charCodeAt(0) - 53;
  return -1;
}

export function solidAt(level: Level, bridges: number, x: number, y: number): boolean {
  const ch = tileAt(level, x, y);
  if (ch === ' ') return false;
  const g = bridgeGroup(ch);
  return g < 0 || (bridges & (1 << g)) !== 0;
}

export function cells(b: Block): [number, number][] {
  if (b.o === 'up') return [[b.x, b.y]];
  if (b.o === 'h')
    return [
      [b.x, b.y],
      [b.x + 1, b.y],
    ];
  return [
    [b.x, b.y],
    [b.x, b.y + 1],
  ];
}

/** Where the block lands when rolled one way. */
export function roll(b: Block, dir: Direction): Block {
  const { x, y, o } = b;
  if (o === 'up') {
    if (dir === 'left') return { x: x - 2, y, o: 'h' };
    if (dir === 'right') return { x: x + 1, y, o: 'h' };
    if (dir === 'up') return { x, y: y - 2, o: 'v' };
    return { x, y: y + 1, o: 'v' };
  }
  if (o === 'h') {
    if (dir === 'left') return { x: x - 1, y, o: 'up' };
    if (dir === 'right') return { x: x + 2, y, o: 'up' };
    if (dir === 'up') return { x, y: y - 1, o: 'h' };
    return { x, y: y + 1, o: 'h' };
  }
  if (dir === 'up') return { x, y: y - 1, o: 'up' };
  if (dir === 'down') return { x, y: y + 2, o: 'up' };
  if (dir === 'left') return { x: x - 1, y, o: 'v' };
  return { x: x + 1, y, o: 'v' };
}

export type Outcome = 'ok' | 'fall' | 'break' | 'win';

export interface StepResult {
  pos: Pos;
  outcome: Outcome;
  /** Switch groups toggled by this move. */
  toggled: number[];
}

/** Rolls once: presses switches, then checks the floor under the block. */
export function step(level: Level, pos: Pos, dir: Direction): StepResult {
  const block = roll(pos.block, dir);
  let bridges = pos.bridges;
  const toggled: number[] = [];
  for (const [x, y] of cells(block)) {
    const ch = tileAt(level, x, y);
    const soft = ch >= 'a' && ch <= 'd';
    const heavy = ch >= 'A' && ch <= 'D' && block.o === 'up';
    if (soft || heavy) {
      const g = ch.toLowerCase().charCodeAt(0) - 97;
      bridges ^= 1 << g;
      toggled.push(g);
    }
  }
  const next: Pos = { block, bridges };
  const under = cells(block);
  if (!under.every(([x, y]) => solidAt(level, bridges, x, y))) return { pos: next, outcome: 'fall', toggled };
  if (block.o === 'up') {
    const ch = tileAt(level, block.x, block.y);
    if (ch === 'f') return { pos: next, outcome: 'break', toggled };
    if (ch === 'G') return { pos: next, outcome: 'win', toggled };
  }
  return { pos: next, outcome: 'ok', toggled };
}

const DIRS: Direction[] = ['up', 'down', 'left', 'right'];
const key = (p: Pos) => `${p.block.x},${p.block.y},${p.block.o},${p.bridges}`;

/** Breadth-first search for the fewest rolls to win, or null if it cannot be done. */
export function solve(level: Level, pos: Pos, limit = 200000): Direction[] | null {
  const prev = new Map<string, { from: string; dir: Direction } | null>([[key(pos), null]]);
  const queue: Pos[] = [pos];
  for (let qi = 0; qi < queue.length && prev.size < limit; qi++) {
    const p = queue[qi];
    for (const dir of DIRS) {
      const r = step(level, p, dir);
      if (r.outcome === 'fall' || r.outcome === 'break') continue;
      const k = key(r.pos);
      if (prev.has(k)) continue;
      prev.set(k, { from: key(p), dir });
      if (r.outcome === 'win') {
        const path: Direction[] = [];
        for (let c: string | undefined = k; c && prev.get(c); c = prev.get(c)!.from) path.unshift(prev.get(c)!.dir);
        return path;
      }
      queue.push(r.pos);
    }
  }
  return null;
}

export function starsFor(moves: number, par: number): number {
  return moves <= par ? 3 : moves <= Math.ceil(par * 1.5) ? 2 : 1;
}
